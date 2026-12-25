import json
import os
import shutil
import subprocess
import tempfile
import zlib
from collections.abc import Callable
from dataclasses import replace
from io import BytesIO
from typing import assert_never
from botocore.exceptions import BotoCoreError, ClientError
from PIL import Image, UnidentifiedImageError
from ninja import UploadedFile
from django.core.files.base import ContentFile, File
from django.core.files.storage import Storage, default_storage
from django.core.files.uploadedfile import TemporaryUploadedFile
from .file import ad_image_path, ad_video_path, audios_path, avatar_path, comic_path, comic_storage, create_stored_file_source, file_extension, hires_path, thumbnail_path, image_path, picture_path, picture_storage, private_storage, quip_image_path, video_path
from .image import convert_image
from ..common.logger import log
from ..common.result import Result, ValidationError
from ..constants.image import THUMBNAIL_MAX_SIDE, AVATAR_SIDE, BANNER_MAX_SIDE, ADVERTISE_IMAGE_WIDTH, ADVERTISE_IMAGE_HEIGHT, QUIP_IMAGE_MAX_SIDE, IMAGE_QUALITY, SMALL_THUMBNAIL_WIDTH, SMALL_THUMBNAIL_HEIGHT, SMALL_THUMBNAIL_QUALITY, SHORT_THUMBNAIL_WIDTH, SHORT_THUMBNAIL_HEIGHT, PAGE_THUMBNAIL_WIDTH, PAGE_THUMBNAIL_HEIGHT
from ..constants.upload import HIRES_EXTENSIONS, HIRES_FORMATS, HIRES_MAX_SIZE, IMAGE_EXTENSIONS, IMAGE_FORMATS, IMAGE_MAX_SIZE, AUDIO_EXTENSIONS, AUDIO_FORMATS, AUDIO_MAX_SIZE, VIDEO_EXTENSIONS, VIDEO_FORMATS, VIDEO_MAX_SIZE, PictureUploadData, UploadRuleData, VideoProbeData
from ..enum.upload import ImageUpload, MediaUpload


type UploadType = ImageUpload | MediaUpload

PROBE_TIMEOUT = 60
TRANSCODE_TIMEOUT = 900
AD_VIDEO_HEIGHT = 720
PROBE_LOCAL_PROTOCOLS = "file"
PROBE_URL_PROTOCOLS = "file,http,https,tcp,tls,crypto"
EXIF_ORIENTATION = 0x0112
EXIF_ROTATED_ORIENTATIONS = {5, 6, 7, 8}
JPEG_SOS = 0xDA
JPEG_APP0 = 0xE0
JPEG_APP1 = 0xE1
JPEG_METADATA_MARKERS = {0xE1, 0xED}
PNG_METADATA_CHUNKS = {b"eXIf", b"tEXt", b"iTXt", b"zTXt"}
WEBP_METADATA_CHUNKS = {b"EXIF", b"XMP "}
WEBP_EXIF_FLAG = 0x08
WEBP_XMP_FLAG = 0x04


def upload_rule(upload_type: UploadType) -> UploadRuleData:
    match upload_type:
        case ImageUpload():
            return UploadRuleData(extensions=IMAGE_EXTENSIONS, content_type_prefix="image/", max_size=IMAGE_MAX_SIZE)
        case MediaUpload.VIDEO | MediaUpload.ADVERTISE:
            return UploadRuleData(extensions=VIDEO_EXTENSIONS, content_type_prefix="video/", max_size=VIDEO_MAX_SIZE)
        case MediaUpload.AUDIO:
            return UploadRuleData(extensions=AUDIO_EXTENSIONS, content_type_prefix="audio/", max_size=AUDIO_MAX_SIZE)
        case MediaUpload.HIRES:
            return UploadRuleData(extensions=HIRES_EXTENSIONS, content_type_prefix="audio/", max_size=HIRES_MAX_SIZE)
        case _:
            assert_never(upload_type)


def validate_uploads(files: list[tuple[UploadedFile | None, UploadType]]) -> Result[None, ValidationError]:
    for file, upload_type in files:
        if file is None:
            continue

        rule = upload_rule(upload_type)
        extension = os.path.splitext(file.name or "")[1].lower()
        content_type = file.content_type or ""
        if extension not in rule.extensions or not content_type.startswith(rule.content_type_prefix):
            log.warning("unsupported type", upload_type=upload_type.value, extension=extension, content_type=content_type)
            return Result.err(ValidationError("error.fileTypeInvalid"))

        if file.size is None or file.size > rule.max_size:
            log.warning("too large", upload_type=upload_type.value, size=file.size)
            return Result.err(ValidationError("error.fileTooLarge"))

        if isinstance(upload_type, ImageUpload) and not is_image(file):
            log.warning("not an image", upload_type=upload_type.value, extension=extension, content_type=content_type)
            return Result.err(ValidationError("error.fileTypeInvalid"))

        if isinstance(upload_type, MediaUpload) and not is_media(file, upload_type):
            log.warning("unsupported format", upload_type=upload_type.value, extension=extension, content_type=content_type)
            return Result.err(ValidationError("error.fileTypeInvalid"))

    return Result.ok(None)


def is_image(file: UploadedFile) -> bool:
    try:
        with Image.open(file) as image:
            image_format = image.format
            image.verify()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError, ValueError):
        return False
    finally:
        file.seek(0)
    return image_format in IMAGE_FORMATS


def media_formats(upload_type: MediaUpload) -> set[str]:
    match upload_type:
        case MediaUpload.VIDEO | MediaUpload.ADVERTISE:
            return VIDEO_FORMATS
        case MediaUpload.AUDIO:
            return AUDIO_FORMATS
        case MediaUpload.HIRES:
            return HIRES_FORMATS
        case _:
            assert_never(upload_type)


def probe_upload[T](file: UploadedFile, probe: Callable[[str], T]) -> T:
    if isinstance(file, TemporaryUploadedFile):
        result = probe(file.temporary_file_path())
    else:
        with tempfile.NamedTemporaryFile() as tmp:
            for chunk in file.chunks():
                tmp.write(chunk)
            tmp.flush()
            result = probe(tmp.name)
    file.seek(0)
    return result


def is_media(file: UploadedFile, upload_type: MediaUpload) -> bool:
    formats = probe_upload(file, probe_formats)
    return len(formats) > 0 and formats <= media_formats(upload_type)


def is_stored_media(path: str, upload_type: MediaUpload) -> bool:
    source = create_stored_file_source(path)
    protocols = PROBE_URL_PROTOCOLS if source.startswith(("http://", "https://")) else PROBE_LOCAL_PROTOCOLS
    formats = probe_formats(source, protocols)
    return len(formats) > 0 and formats <= media_formats(upload_type)


def probe_formats(path: str, protocols: str = PROBE_LOCAL_PROTOCOLS) -> set[str]:
    ffprobe_path = shutil.which("ffprobe") or "ffprobe"
    cmd = [ffprobe_path, "-v", "error", "-protocol_whitelist", protocols, "-show_entries", "format=format_name", "-of", "json", path]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=PROBE_TIMEOUT)
    except (OSError, subprocess.TimeoutExpired) as e:
        log.error("ffprobe failed", exc=e, path=path.split("?")[0])
        return set()

    if result.returncode != 0:
        log.warning("ffprobe rejected", path=path.split("?")[0], stderr=result.stderr)
        return set()

    try:
        format_name: str = json.loads(result.stdout)["format"]["format_name"]
    except (json.JSONDecodeError, KeyError, TypeError) as e:
        log.warning("ffprobe output invalid", exc=e, path=path.split("?")[0])
        return set()
    return set(format_name.split(","))


def probe_duration(path: str) -> float:
    ffprobe_path = shutil.which("ffprobe") or "ffprobe"
    cmd = [ffprobe_path, "-v", "error", "-protocol_whitelist", PROBE_LOCAL_PROTOCOLS, "-show_entries", "format=duration", "-of", "json", path]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=PROBE_TIMEOUT)
        duration = float(json.loads(result.stdout)["format"]["duration"])
    except (OSError, subprocess.TimeoutExpired, json.JSONDecodeError, KeyError, TypeError, ValueError) as e:
        log.warning("ffprobe output invalid", exc=e, path=path)
        return 0.0
    return duration


def probe_stored_video(path: str) -> VideoProbeData | None:
    source = create_stored_file_source(path)
    protocols = PROBE_URL_PROTOCOLS if source.startswith(("http://", "https://")) else PROBE_LOCAL_PROTOCOLS
    ffprobe_path = shutil.which("ffprobe") or "ffprobe"
    cmd = [ffprobe_path, "-v", "error", "-protocol_whitelist", protocols, "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation:format=duration", "-of", "json", source]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=PROBE_TIMEOUT)
        output = json.loads(result.stdout)
        stream = output["streams"][0]
        width, height = int(stream["width"]), int(stream["height"])
        rotation = next((int(x["rotation"]) for x in stream.get("side_data_list", []) if "rotation" in x), 0)
        duration = float(output["format"]["duration"])
    except (OSError, subprocess.TimeoutExpired, json.JSONDecodeError, KeyError, IndexError, TypeError, ValueError) as e:
        log.warning("ffprobe output invalid", exc=e, path=path)
        return None

    if abs(rotation) % 180 == 90:
        width, height = height, width
    return VideoProbeData(width=width, height=height, duration=duration)


def transcode_ad_video(path: str, output_path: str) -> bool:
    ffmpeg_path = shutil.which("ffmpeg") or "ffmpeg"
    cmd = [
        ffmpeg_path, "-hide_banner", "-loglevel", "error", "-y", "-i", path,
        "-vf", f"scale=-2:min({AD_VIDEO_HEIGHT}\\,ih)",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", output_path,
    ]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=TRANSCODE_TIMEOUT)
    except (OSError, subprocess.TimeoutExpired) as e:
        log.error("ffmpeg failed", exc=e)
        return False

    if result.returncode != 0:
        log.warning("ffmpeg rejected", stderr=result.stderr)
        return False
    return True


def convert_ad_upload(file: UploadedFile) -> Result[ContentFile, ValidationError]:
    with tempfile.TemporaryDirectory() as directory:
        output_path = os.path.join(directory, "advertise.mp4")
        is_ok = probe_upload(file, lambda path: transcode_ad_video(path, output_path))
        if not is_ok:
            return Result.err(ValidationError("error.fileTypeInvalid"))

        with open(output_path, "rb") as f:
            return Result.ok(ContentFile(f.read(), name="advertise.mp4"))


def save_upload(file: UploadedFile | ContentFile, upload_type: UploadType, ulid: str) -> str:
    filename = file.name or "upload"
    extension = file_extension(filename)
    match upload_type:
        case ImageUpload.COMIC_PAGE:
            content, _ = strip_image_upload(file)
            return save_page_thumbnail(content, comic_path(ulid, extension), comic_storage())
        case ImageUpload():
            path = image_upload_path(upload_type, ulid, extension)
            if thumbnail_path(path) != path:
                return save_thumbnail(resize_upload(file, THUMBNAIL_MAX_SIDE, THUMBNAIL_MAX_SIDE), path)
        case MediaUpload.VIDEO:
            path = video_path(upload_type, ulid, extension)
        case MediaUpload.ADVERTISE:
            path = ad_video_path(ulid, extension)
        case MediaUpload.AUDIO:
            path = audios_path(ulid, extension)
        case MediaUpload.HIRES:
            return private_storage().save(hires_path(ulid), file)
        case _:
            assert_never(upload_type)
    return default_storage.save(path, file)


def create_small_thumbnail(file: File, width: int = SMALL_THUMBNAIL_WIDTH, height: int = SMALL_THUMBNAIL_HEIGHT) -> ContentFile:
    content, _, _ = convert_image(file, width, height, True, "WEBP", SMALL_THUMBNAIL_QUALITY)
    return content


def save_thumbnail(file: File, path: str, width: int = SMALL_THUMBNAIL_WIDTH, height: int = SMALL_THUMBNAIL_HEIGHT) -> str:
    small = create_small_thumbnail(file, width, height)
    file.seek(0)
    saved_path = default_storage.save(path, file)
    default_storage.save(thumbnail_path(saved_path), small)
    return saved_path


def save_short_thumbnail(file: UploadedFile, ulid: str) -> str:
    extension = file_extension(file.name or "upload")
    content = resize_upload(file, THUMBNAIL_MAX_SIDE, THUMBNAIL_MAX_SIDE)
    return save_thumbnail(content, image_path(ImageUpload.VIDEO, ulid, extension), SHORT_THUMBNAIL_WIDTH, SHORT_THUMBNAIL_HEIGHT)


def save_page_thumbnail(file: File, path: str, storage: Storage) -> str:
    small = create_small_thumbnail(file, PAGE_THUMBNAIL_WIDTH, PAGE_THUMBNAIL_HEIGHT)
    file.seek(0)
    saved_path = storage.save(path, file)
    storage.save(thumbnail_path(saved_path), small)
    return saved_path


def strip_image_upload(file: UploadedFile | ContentFile) -> tuple[ContentFile, PictureUploadData]:
    with Image.open(file) as image:
        image_format = image.format or ""
        orientation = image.getexif().get(EXIF_ORIENTATION, 1)
        width, height = image.size
    if orientation in EXIF_ROTATED_ORIENTATIONS:
        width, height = height, width
    file.seek(0)
    content = ContentFile(remove_image_metadata(file.read(), image_format, orientation))
    return content, PictureUploadData(image="", width=width, height=height, format=image_format)


def resize_image_upload(content: ContentFile, data: PictureUploadData, width: int, height: int, is_cover: bool = False) -> tuple[ContentFile, PictureUploadData]:
    raw = content.read()
    with Image.open(BytesIO(raw)) as image:
        is_animated = data.format != "JPEG" and getattr(image, "is_animated", False)
        is_small = data.width <= width or data.height <= height if is_cover else data.width <= width and data.height <= height
        if is_small or is_animated:
            return ContentFile(raw), data
    content, new_width, new_height = convert_image(BytesIO(raw), width, height, is_cover, data.format, IMAGE_QUALITY)
    return content, replace(data, width=new_width, height=new_height)


def save_picture_upload(file: UploadedFile, ulid: str) -> PictureUploadData:
    extension = file_extension(file.name or "upload")
    content, data = strip_image_upload(file)
    path = save_page_thumbnail(content, picture_path(ulid, extension), picture_storage())
    return replace(data, image=path)


def save_quip_upload(file: UploadedFile, ulid: str) -> PictureUploadData:
    extension = file_extension(file.name or "upload")
    stripped, stripped_data = strip_image_upload(file)
    content, data = resize_image_upload(stripped, stripped_data, QUIP_IMAGE_MAX_SIDE, QUIP_IMAGE_MAX_SIDE)
    path = save_thumbnail(content, quip_image_path(ulid, extension))
    return replace(data, image=path)


def resize_upload(file: UploadedFile | ContentFile, width: int, height: int, is_cover: bool = False) -> ContentFile:
    stripped, stripped_data = strip_image_upload(file)
    content, _ = resize_image_upload(stripped, stripped_data, width, height, is_cover)
    return content


def save_avatar_upload(file: UploadedFile, upload_type: ImageUpload, ulid: str) -> str:
    extension = file_extension(file.name or "upload")
    content = resize_upload(file, AVATAR_SIDE, AVATAR_SIDE, is_cover=True)
    return default_storage.save(avatar_path(upload_type, ulid, extension), content)


def save_banner_upload(file: UploadedFile, ulid: str) -> str:
    extension = file_extension(file.name or "upload")
    content = resize_upload(file, BANNER_MAX_SIDE, BANNER_MAX_SIDE)
    return default_storage.save(avatar_path(ImageUpload.USER, ulid, extension), content)


def save_advertise_upload(file: UploadedFile, ulid: str) -> str:
    extension = file_extension(file.name or "upload")
    content = resize_upload(file, ADVERTISE_IMAGE_WIDTH, ADVERTISE_IMAGE_HEIGHT, is_cover=True)
    return default_storage.save(ad_image_path(ulid, extension), content)


def shrink_image(path: str, width: int, height: int, is_cover: bool) -> bool:
    if not path.startswith("images/"):
        return False
    try:
        with default_storage.open(path) as file:
            raw = file.read()
        content = resize_upload(ContentFile(raw), width, height, is_cover).read()
        if content == raw:
            return False
        with default_storage.open(path, "wb") as file:
            file.write(content)
    except (BotoCoreError, ClientError, Image.DecompressionBombError, OSError, SyntaxError, ValueError) as e:
        log.error("image failed", exc=e, path=path)
        return False
    return True


def shrink_banner(path: str) -> bool:
    return shrink_image(path, BANNER_MAX_SIDE, BANNER_MAX_SIDE, is_cover=False)


def shrink_advertise_image(path: str) -> bool:
    return shrink_image(path, ADVERTISE_IMAGE_WIDTH, ADVERTISE_IMAGE_HEIGHT, is_cover=True)


def remove_image_metadata(data: bytes, image_format: str, orientation: int) -> bytes:
    match image_format:
        case "JPEG":
            return remove_jpeg_metadata(data, orientation)
        case "PNG":
            return remove_png_metadata(data, orientation)
        case "WEBP":
            return remove_webp_metadata(data, orientation)
        case _:
            return data


def orientation_exif(orientation: int) -> bytes:
    exif = Image.Exif()
    exif[EXIF_ORIENTATION] = orientation
    return exif.tobytes()


def remove_jpeg_metadata(data: bytes, orientation: int) -> bytes:
    segments: list[bytes] = []
    i = 2
    while i + 4 <= len(data) and data[i] == 0xFF:
        marker = data[i + 1]
        if marker == JPEG_SOS:
            break
        end = i + 2 + int.from_bytes(data[i + 2:i + 4], "big")
        if marker not in JPEG_METADATA_MARKERS:
            segments.append(data[i:end])
        i = end
    if orientation != 1:
        exif = orientation_exif(orientation)
        app0 = 1 if len(segments) > 0 and segments[0][1] == JPEG_APP0 else 0
        segments.insert(app0, bytes([0xFF, JPEG_APP1]) + (len(exif) + 2).to_bytes(2, "big") + exif)
    return data[:2] + b"".join(segments) + data[i:]


def png_chunk(chunk_type: bytes, body: bytes) -> bytes:
    return len(body).to_bytes(4, "big") + chunk_type + body + zlib.crc32(chunk_type + body).to_bytes(4, "big")


def remove_png_metadata(data: bytes, orientation: int) -> bytes:
    chunks: list[bytes] = []
    i = 8
    while i + 8 <= len(data):
        length = int.from_bytes(data[i:i + 4], "big")
        chunk_type = data[i + 4:i + 8]
        end = i + 12 + length
        if chunk_type == b"IDAT" and orientation != 1 and not any(c[4:8] == b"eXIf" for c in chunks):
            chunks.append(png_chunk(b"eXIf", orientation_exif(orientation)[6:]))
        if chunk_type not in PNG_METADATA_CHUNKS:
            chunks.append(data[i:end])
        i = end
    return data[:8] + b"".join(chunks)


def webp_chunk(fourcc: bytes, body: bytes) -> bytes:
    return fourcc + len(body).to_bytes(4, "little") + body + (b"\x00" if len(body) % 2 == 1 else b"")


def remove_webp_metadata(data: bytes, orientation: int) -> bytes:
    chunks: list[bytes] = []
    i = 12
    while i + 8 <= len(data):
        fourcc = data[i:i + 4]
        length = int.from_bytes(data[i + 4:i + 8], "little")
        body = data[i + 8:i + 8 + length]
        i += 8 + length + length % 2
        if fourcc in WEBP_METADATA_CHUNKS:
            continue
        if fourcc == b"VP8X":
            flags = body[0] & ~(WEBP_EXIF_FLAG | WEBP_XMP_FLAG)
            if orientation != 1:
                flags |= WEBP_EXIF_FLAG
            body = bytes([flags]) + body[1:]
        chunks.append(webp_chunk(fourcc, body))
    if orientation != 1 and any(c[:4] == b"VP8X" for c in chunks):
        chunks.append(webp_chunk(b"EXIF", orientation_exif(orientation)[6:]))
    payload = b"WEBP" + b"".join(chunks)
    return b"RIFF" + len(payload).to_bytes(4, "little") + payload


def image_upload_path(upload_type: ImageUpload, ulid: str, extension: str) -> str:
    match upload_type:
        case ImageUpload.USER | ImageUpload.CHANNEL:
            return avatar_path(upload_type, ulid, extension)
        case ImageUpload.VIDEO | ImageUpload.AUDIO | ImageUpload.BLOG | ImageUpload.COMIC | ImageUpload.PICTURE | ImageUpload.CHAT:
            return image_path(upload_type, ulid, extension)
        case ImageUpload.QUIP:
            return quip_image_path(ulid, extension)
        case ImageUpload.ADVERTISE:
            return ad_image_path(ulid, extension)
        case _:
            assert False, f"未対応のUploadType: {upload_type}"

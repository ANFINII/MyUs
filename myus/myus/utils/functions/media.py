import json
import os
import shutil
import subprocess
import tempfile
from collections.abc import Callable
from io import BytesIO
from typing import TypeVar, assert_never
from PIL import Image, ImageOps, UnidentifiedImageError
from ninja import UploadedFile
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import TemporaryUploadedFile
from .file import advertise_image_path, advertise_video_path, audios_path, avatar_path, comic_path, comic_storage, file_extension, hires_path, image_path, picture_original_path, picture_storage, private_storage, video_path
from ..common.logger import log
from ..common.result import Result, ValidationError
from ..constants.upload import HIRES_EXTENSIONS, HIRES_FORMATS, HIRES_MAX_SIZE, IMAGE_EXTENSIONS, IMAGE_FORMATS, IMAGE_MAX_SIZE, AUDIO_EXTENSIONS, AUDIO_FORMATS, AUDIO_MAX_SIZE, VIDEO_EXTENSIONS, VIDEO_FORMATS, VIDEO_MAX_SIZE, PICTURE_IMAGE_MAX_SIDE, PICTURE_IMAGE_QUALITY, PictureUploadData, UploadRuleData
from ..enum.upload import ImageUpload, MediaUpload


type UploadType = ImageUpload | MediaUpload

PROBE_TIMEOUT = 60

T = TypeVar("T")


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


def probe_upload(file: UploadedFile, probe: Callable[[str], T]) -> T:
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


def probe_formats(path: str) -> set[str]:
    ffprobe_path = shutil.which("ffprobe") or "ffprobe"
    cmd = [ffprobe_path, "-v", "error", "-protocol_whitelist", "file", "-show_entries", "format=format_name", "-of", "json", path]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=PROBE_TIMEOUT)
    except (OSError, subprocess.TimeoutExpired) as e:
        log.error("ffprobe failed", exc=e, path=path)
        return set()

    if result.returncode != 0:
        log.warning("ffprobe rejected", path=path, stderr=result.stderr)
        return set()

    try:
        format_name: str = json.loads(result.stdout)["format"]["format_name"]
    except (json.JSONDecodeError, KeyError, TypeError) as e:
        log.warning("ffprobe output invalid", exc=e, path=path)
        return set()
    return set(format_name.split(","))


def save_upload(file: UploadedFile, upload_type: UploadType, ulid: str) -> str:
    filename = file.name or "upload"
    extension = file_extension(filename)
    match upload_type:
        case ImageUpload.COMIC_PAGE:
            return comic_storage().save(comic_path(ulid, extension), file)
        case ImageUpload.PICTURE_ORIGINAL:
            return picture_storage().save(picture_original_path(ulid, extension), file)
        case ImageUpload():
            path = image_upload_path(upload_type, ulid, extension)
        case MediaUpload.VIDEO:
            path = video_path(upload_type, ulid, extension)
        case MediaUpload.ADVERTISE:
            path = advertise_video_path(ulid, extension)
        case MediaUpload.AUDIO:
            path = audios_path(ulid, extension)
        case MediaUpload.HIRES:
            return private_storage().save(hires_path(ulid), file)
        case _:
            assert_never(upload_type)
    return default_storage.save(path, file)


def save_picture_upload(file: UploadedFile, ulid: str) -> PictureUploadData:
    extension = file_extension(file.name or "upload")
    with Image.open(file) as image:
        image_format = image.format or ""
        if getattr(image, "is_animated", False):
            width, height = image.size
            file.seek(0)
            content = ContentFile(file.read())
        else:
            resized = ImageOps.exif_transpose(image)
            width, height = resized.size
            resized.thumbnail((PICTURE_IMAGE_MAX_SIDE, PICTURE_IMAGE_MAX_SIDE))
            content = ContentFile(encode_image(resized, image_format))
    file.seek(0)
    original = save_upload(file, ImageUpload.PICTURE_ORIGINAL, ulid)
    path = default_storage.save(image_path(ImageUpload.PICTURE, ulid, extension), content)
    return PictureUploadData(image=path, original=original, width=width, height=height, size=file.size or 0, format=image_format)


def encode_image(image: Image.Image, image_format: str) -> bytes:
    buffer = BytesIO()
    if image_format == "JPEG" and image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    image.save(buffer, format=image_format, quality=PICTURE_IMAGE_QUALITY)
    return buffer.getvalue()


def image_upload_path(upload_type: ImageUpload, ulid: str, extension: str) -> str:
    match upload_type:
        case ImageUpload.USER | ImageUpload.CHANNEL:
            return avatar_path(upload_type, ulid, extension)
        case ImageUpload.VIDEO | ImageUpload.AUDIO | ImageUpload.BLOG | ImageUpload.COMIC | ImageUpload.PICTURE:
            return image_path(upload_type, ulid, extension)
        case ImageUpload.ADVERTISE:
            return advertise_image_path(ulid, extension)
        case _:
            assert False, f"未対応のUploadType: {upload_type}"

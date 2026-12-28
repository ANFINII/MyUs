import hashlib
import posixpath
import re
import shutil
import tempfile
import time
import zipfile
from pathlib import Path
from typing import IO, Any
from botocore.exceptions import BotoCoreError, ClientError
from storages.backends.s3 import S3Storage
from django.conf import settings
from django.core import signing
from django.core.files import File
from django.core.files.storage import Storage, storages
from django.utils.http import content_disposition_header
from .common import create_url, new_ulid
from ..common.logger import log
from ..constants.upload import UPLOAD_TOKEN_EXPIRE, UPLOAD_URL_EXPIRE, HIRES_STREAM_EXPIRE, MultipartUploadData, ZipFileData
from ..enum.upload import ImageUpload, MediaUpload


UPLOAD_TOKEN_SALT = "upload"
UPLOAD_PART_SALT = "upload_part"
ZIP_CHUNK_SIZE = 1024 * 1024
FILENAME_MAX_LENGTH = 80


def file_extension(filename: str) -> str:
    return Path(filename).suffix.lower()


def profile_image_path(type: ImageUpload, ulid: str, extension: str) -> str:
    return f"images/{type.value}/{ulid}/{new_ulid()}{extension}"


def image_path(type: ImageUpload, ulid: str, extension: str) -> str:
    return f"images/{type.value}/channel_{ulid}/{new_ulid()}{extension}"


def thumbnail_path(path: str) -> str:
    directory, name = posixpath.split(path)
    if not posixpath.basename(directory).startswith("channel_") and not directory.startswith("images/quip/"):
        return path
    return posixpath.join(directory, f"{Path(name).stem}_small.webp")


def create_thumbnail_url(path: str) -> str:
    return create_url(thumbnail_path(path))


def video_path(type: MediaUpload, ulid: str, extension: str) -> str:
    name = new_ulid()
    return f"videos/{type.value}/channel_{ulid}/{name}/{name}{extension}"


def audios_path(ulid: str, extension: str) -> str:
    return f"audios/channel_{ulid}/{new_ulid()}{extension}"


def hires_path(ulid: str) -> str:
    return f"hires/channel_{ulid}/{new_ulid()}.flac"


def comic_path(ulid: str, extension: str) -> str:
    return f"comics/channel_{ulid}/{new_ulid()}{extension}"


def picture_path(ulid: str, extension: str) -> str:
    return f"pictures/channel_{ulid}/{new_ulid()}{extension}"


def quip_image_path(ulid: str, extension: str) -> str:
    return f"images/quip/user_{ulid}/{new_ulid()}{extension}"


def ad_image_path(ulid: str, extension: str) -> str:
    return f"images/advertise/user_{ulid}/{new_ulid()}{extension}"


def ad_video_path(ulid: str, extension: str) -> str:
    return f"videos/advertise/user_{ulid}/{new_ulid()}{extension}"


def avatar_upload(obj: Any, filename: str) -> str:
    type_map: dict[str, ImageUpload] = {
        "User": ImageUpload.USER,
        "UserMypage": ImageUpload.USER,
        "Channel": ImageUpload.CHANNEL,
    }
    upload_type = type_map[type(obj).__name__]
    ulid = str(obj.ulid) if hasattr(obj, "ulid") else str(obj.user.ulid)
    return profile_image_path(upload_type, ulid, file_extension(filename))


def thumbnail_upload(obj: Any, filename: str) -> str:
    type_map: dict[str, ImageUpload] = {
        "Video": ImageUpload.VIDEO,
        "Blog": ImageUpload.BLOG,
        "Comic": ImageUpload.COMIC,
        "Picture": ImageUpload.PICTURE,
        "Chat": ImageUpload.CHAT,
    }
    upload_type = type_map[type(obj).__name__]
    return image_path(upload_type, str(obj.channel.ulid), file_extension(filename))


def video_upload(obj: Any, filename: str) -> str:
    return video_path(MediaUpload.VIDEO, str(obj.channel.ulid), file_extension(filename))


def audio_upload(obj: Any, filename: str) -> str:
    return audios_path(str(obj.channel.ulid), file_extension(filename))


def hires_upload(obj: Any, filename: str) -> str:
    return hires_path(str(obj.audio.channel.ulid))


def comic_upload(obj: Any, filename: str) -> str:
    return comic_path(str(obj.channel.ulid), file_extension(filename))


def ad_image_upload(obj: Any, filename: str) -> str:
    return ad_image_path(str(obj.author.ulid), file_extension(filename))


def ad_video_upload(obj: Any, filename: str) -> str:
    return ad_video_path(str(obj.author.ulid), file_extension(filename))


def public_storage() -> Storage:
    return storages["default"]


def private_storage() -> Storage:
    return storages["private"]


def picture_storage() -> Storage:
    return storages["picture"]


def create_download_url(storage: Storage, name: str) -> str:
    if isinstance(storage, S3Storage):
        url: str = storage.url(name, parameters={"ResponseContentDisposition": content_disposition_header(True, Path(name).name)})
        return url
    return storage.url(name)


def safe_filename(title: str) -> str:
    return re.sub(r'[/\\:*?"<>|\x00-\x1f]', "_", title)[:FILENAME_MAX_LENGTH].strip(" .") or "download"


def copy_stored_file(storage: Storage, path: str, target: IO[bytes]) -> None:
    if isinstance(storage, S3Storage):
        body = storage.connection.meta.client.get_object(Bucket=storage.bucket_name, Key=path)["Body"]
        shutil.copyfileobj(body, target, ZIP_CHUNK_SIZE)
        return
    with storage.open(path, "rb") as source:
        shutil.copyfileobj(source, target, ZIP_CHUNK_SIZE)


def create_zip(storage: Storage, title: str, files: list[ZipFileData]) -> str:
    digest = hashlib.sha256("\n".join(f"{f.path}:{f.name}" for f in files).encode()).hexdigest()
    path = f"download/{digest}/{safe_filename(title)}.zip"
    if storage.exists(path):
        return path

    with tempfile.TemporaryFile() as tmp:
        with zipfile.ZipFile(tmp, "w", zipfile.ZIP_STORED) as archive:
            for f in files:
                info = zipfile.ZipInfo(f.name, date_time=time.localtime()[:6])
                with archive.open(info, "w") as target:
                    copy_stored_file(f.storage, f.path, target)
        return storage.save(path, File(tmp))


def create_stream_url(storage: Storage, name: str) -> str:
    if isinstance(storage, S3Storage):
        url: str = storage.url(name, parameters={"ResponseContentType": "audio/flac"}, expire=HIRES_STREAM_EXPIRE)
        return url
    return storage.url(name)


def comic_storage() -> Storage:
    return storages["comic"]


def create_comic_page_url(path: str) -> str:
    return comic_storage().url(path)


def create_picture_image_url(path: str) -> str:
    return picture_storage().url(path)


def multipart_dir(upload_id: str) -> Path:
    return Path(settings.MEDIA_ROOT) / ".multipart" / upload_id


def start_multipart_upload(path: str, content_type: str) -> str:
    storage = storages["default"]
    if isinstance(storage, S3Storage):
        ret = storage.connection.meta.client.create_multipart_upload(Bucket=storage.bucket_name, Key=path, ContentType=content_type)
        s3_upload_id: str = ret["UploadId"]
        return s3_upload_id
    upload_id = new_ulid()
    multipart_dir(upload_id).mkdir(parents=True)
    return upload_id


def create_upload_part_url(path: str, upload_id: str, part_number: int) -> str:
    storage = storages["default"]
    if isinstance(storage, S3Storage):
        params = {"Bucket": storage.bucket_name, "Key": path, "UploadId": upload_id, "PartNumber": part_number}
        url: str = storage.connection.meta.client.generate_presigned_url("upload_part", Params=params, ExpiresIn=UPLOAD_URL_EXPIRE)
        return url
    token = signing.dumps([upload_id, part_number], salt=UPLOAD_PART_SALT)
    return f"{settings.DOMAIN_URL}/upload/{token}"


def complete_multipart_upload(path: str, upload_id: str) -> None:
    storage = storages["default"]
    if isinstance(storage, S3Storage):
        client = storage.connection.meta.client
        pages = client.get_paginator("list_parts").paginate(Bucket=storage.bucket_name, Key=path, UploadId=upload_id)
        parts = [{"PartNumber": p["PartNumber"], "ETag": p["ETag"]} for page in pages for p in page.get("Parts", [])]
        client.complete_multipart_upload(Bucket=storage.bucket_name, Key=path, UploadId=upload_id, MultipartUpload={"Parts": parts})
        return
    part_dir = multipart_dir(upload_id)
    target = Path(storage.path(path))
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("wb") as out:
        for part in sorted(part_dir.iterdir(), key=lambda f: int(f.name)):
            with part.open("rb") as f:
                shutil.copyfileobj(f, out)
    shutil.rmtree(part_dir)


def abort_multipart_upload(path: str, upload_id: str) -> None:
    storage = storages["default"]
    if isinstance(storage, S3Storage):
        storage.connection.meta.client.abort_multipart_upload(Bucket=storage.bucket_name, Key=path, UploadId=upload_id)
        return
    shutil.rmtree(multipart_dir(upload_id), ignore_errors=True)


def create_stored_file_source(path: str) -> str:
    storage = storages["default"]
    if isinstance(storage, S3Storage):
        params = {"Bucket": storage.bucket_name, "Key": path}
        url: str = storage.connection.meta.client.generate_presigned_url("get_object", Params=params, ExpiresIn=UPLOAD_URL_EXPIRE)
        return url
    return storage.path(path)


def create_upload_token(data: MultipartUploadData) -> str:
    return signing.dumps([data.path, data.upload_id, data.user_id], salt=UPLOAD_TOKEN_SALT)


def read_upload_token(token: str) -> MultipartUploadData | None:
    try:
        path, upload_id, user_id = signing.loads(token, salt=UPLOAD_TOKEN_SALT, max_age=UPLOAD_TOKEN_EXPIRE)
    except (signing.BadSignature, TypeError, ValueError):
        return None
    return MultipartUploadData(path=path, upload_id=upload_id, user_id=user_id)


def stored_file_size(path: str) -> int:
    return storages["default"].size(path)


def delete_stored_file(path: str) -> None:
    storages["default"].delete(path)


def delete_stored_files(paths: list[str], storage: Storage) -> None:
    for path in paths:
        if path == "":
            continue
        try:
            storage.delete(path)
        except (BotoCoreError, ClientError, OSError) as e:
            log.error("delete failed", exc=e, path=path)


def delete_thumbnails(paths: list[str], storage: Storage) -> None:
    delete_stored_files([p for path in paths for p in (path, thumbnail_path(path))], storage)


def original_video_path(path: str) -> str:
    storage = public_storage()
    directory, name = posixpath.split(path)
    stem = name.split("_")[0].split(".")[0]
    try:
        _, names = storage.listdir(directory)
    except (BotoCoreError, ClientError, OSError) as e:
        log.error("list failed", exc=e, path=path)
        return ""
    return next((posixpath.join(directory, n) for n in names if n.split(".")[0] == stem), "")


def delete_video_files(path: str) -> None:
    if path == "":
        return
    storage = public_storage()
    directory, name = posixpath.split(path)
    stem = name.split("_")[0].split(".")[0]
    try:
        _, names = storage.listdir(directory)
    except (BotoCoreError, ClientError, OSError) as e:
        log.error("list failed", exc=e, path=path)
        return
    delete_stored_files([posixpath.join(directory, n) for n in names if n.startswith(stem)], storage)

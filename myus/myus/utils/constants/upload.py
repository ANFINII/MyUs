from dataclasses import dataclass
from django.core.files.storage import Storage


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
IMAGE_FORMATS = {"JPEG", "PNG", "GIF", "WEBP"}
PICTURE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
PICTURE_FORMATS = {"JPEG", "PNG"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".aac", ".wma", ".aiff"}
HIRES_EXTENSIONS = {".flac"}
VIDEO_FORMATS = {"mov", "mp4", "m4a", "3gp", "3g2", "mj2", "matroska", "webm", "avi"}
AUDIO_FORMATS = {"mp3", "wav", "flac", "ogg", "mov", "mp4", "m4a", "3gp", "3g2", "mj2", "aac", "asf", "aiff"}
HIRES_FORMATS = {"flac"}
IMAGE_MAX_SIZE = 20 * 1024 * 1024
PICTURE_MAX_SIZE = 30 * 1024 * 1024
VIDEO_MAX_SIZE = 5 * 1024 * 1024 * 1024
AUDIO_MAX_SIZE = 500 * 1024 * 1024
HIRES_MAX_SIZE = 1024 * 1024 * 1024
UPLOAD_PART_SIZE = 100 * 1024 * 1024
UPLOAD_MAX_PART_COUNT = 10000
UPLOAD_MAX_PART_URLS = 50
UPLOAD_URL_EXPIRE = 60 * 60
HIRES_STREAM_EXPIRE = 60 * 60
UPLOAD_TOKEN_EXPIRE = 24 * 60 * 60
MEDIA_TOKEN_STEP_SECONDS = 24 * 60 * 60
MEDIA_TOKEN_PATHS = ("videos/video/", "audios/")


@dataclass(frozen=True, slots=True)
class UploadRuleData:
    extensions: set[str]
    content_type_prefix: str
    max_size: int


@dataclass(frozen=True, slots=True)
class PictureUploadData:
    image: str
    format: str
    width: int
    height: int


@dataclass(frozen=True, slots=True)
class VideoProbeData:
    width: int
    height: int
    duration: float


@dataclass(frozen=True, slots=True)
class ZipFileData:
    storage: Storage
    path: str
    name: str


@dataclass(frozen=True, slots=True)
class MultipartUploadData:
    path: str
    upload_id: str
    user_id: int

from dataclasses import dataclass


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
IMAGE_FORMATS = {"JPEG", "PNG", "GIF", "WEBP"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".aac", ".wma", ".aiff"}
HIRES_EXTENSIONS = {".flac"}
CAPTIONS_EXTENSIONS = {".vtt"}
VIDEO_FORMATS = {"mov", "mp4", "m4a", "3gp", "3g2", "mj2", "matroska", "webm", "avi"}
AUDIO_FORMATS = {"mp3", "wav", "flac", "ogg", "mov", "mp4", "m4a", "3gp", "3g2", "mj2", "aac", "asf", "aiff"}
HIRES_FORMATS = {"flac"}
CAPTIONS_FORMATS = {"webvtt"}
IMAGE_MAX_SIZE = 20 * 1024 * 1024
PICTURE_THUMBNAIL_MAX_SIDE = 1280
PICTURE_THUMBNAIL_QUALITY = 90
VIDEO_MAX_SIZE = 5 * 1024 * 1024 * 1024
AUDIO_MAX_SIZE = 500 * 1024 * 1024
HIRES_MAX_SIZE = 1024 * 1024 * 1024
CAPTIONS_MAX_SIZE = 5 * 1024 * 1024


@dataclass(frozen=True, slots=True)
class UploadRuleData:
    extensions: set[str]
    content_type_prefix: str
    max_size: int


@dataclass(frozen=True, slots=True)
class PictureUploadData:
    image: str
    width: int
    height: int
    format: str

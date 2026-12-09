from dataclasses import dataclass
from datetime import datetime
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class VideoCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    video_upload: str
    is_ad_shown: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class VideoUploadCreateDTO:
    channel_ulid: str
    filename: str
    content_type: str
    size: int


@dataclass(frozen=True, slots=True)
class VideoUploadPartDTO:
    token: str
    part_numbers: list[int]


@dataclass(frozen=True, slots=True)
class VideoUpdateDTO:
    category_ulid: str
    title: str
    content: str
    video_upload: str
    is_ad_shown: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class VideoDetailDTO(MediaDetailDTO):
    thumbnail: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentDTO]


@dataclass(frozen=True, slots=True)
class VideoUploadDTO:
    token: str
    part_size: int
    part_count: int

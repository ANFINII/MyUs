from dataclasses import dataclass
from datetime import datetime
from myus.utils.constants.upload import UploadPartData
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class VideoCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    title: str
    content: str
    video_upload: str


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
class VideoUploadCompleteDTO:
    token: str
    parts: list[UploadPartData]


@dataclass(frozen=True, slots=True)
class VideoUpdateDTO:
    category_ulid: str
    title: str
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    video_upload: str


@dataclass(frozen=True, slots=True)
class VideoDetailDTO(MediaDetailDTO):
    image: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentDTO]


@dataclass(frozen=True, slots=True)
class VideoUploadDTO:
    token: str
    part_size: int
    part_count: int

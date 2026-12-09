from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import EncodeStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title


class VideoCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    video_upload: str
    is_ad_shown: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class VideoUploadCreateIn(BaseModel):
    channel_ulid: str
    filename: str
    content_type: str
    size: int


class VideoUploadPartIn(BaseModel):
    token: str
    part_numbers: list[int]


class VideoUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    video_upload: str
    is_ad_shown: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class VideoUploadOut(BaseModel):
    token: str
    part_size: int
    part_count: int


class VideoUploadPartOut(BaseModel):
    urls: list[str]


class VideoOut(MediaOut):
    thumbnail: str
    video: str
    convert: str
    encode_status: EncodeStatus
    is_ad_shown: bool


class VideoListOut(BaseModel):
    total: int
    items: list[VideoOut]


class VideoDetailOut(MediaDetailOut):
    thumbnail: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentOut]


class VideoDetailsOut(BaseModel):
    detail: VideoDetailOut
    list: list[VideoOut]
    series: MediaSeriesOut[VideoOut]

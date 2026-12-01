from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import EncodeStatus
from ..schema import MediaOut, MediaDetailOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title


class VideoCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    title: Title
    content: str
    video_upload: str


class VideoUploadCreateIn(BaseModel):
    channel_ulid: str
    filename: str
    content_type: str
    size: int


class VideoUploadPartIn(BaseModel):
    token: str
    part_numbers: list[int]


class UploadPartIn(BaseModel):
    part_number: int
    etag: str


class VideoUploadCompleteIn(BaseModel):
    token: str
    parts: list[UploadPartIn]


class VideoUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    video_upload: str


class VideoUploadOut(BaseModel):
    token: str
    part_size: int
    part_count: int


class VideoUploadPartOut(BaseModel):
    urls: list[str]


class VideoOut(MediaOut):
    image: str
    video: str
    convert: str
    encode_status: EncodeStatus
    is_ad_shown: bool


class VideoListOut(BaseModel):
    items: list[VideoOut]
    total: int


class VideoDetailOut(MediaDetailOut):
    image: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentOut]


class VideoSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[VideoOut]


class VideoDetailsOut(BaseModel):
    detail: VideoDetailOut
    list: list[VideoOut]
    series: VideoSeriesOut

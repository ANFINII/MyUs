from datetime import date, datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.analytics.interface import RETENTION_POSITIONS
from myus.utils.enum.analytics import AnalyticsSource
from myus.utils.enum.media import MediaType
from ...common.schema import Title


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


class AudioCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    lyric: str


class BlogCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    richtext: str
    paid_text: str
    price: int


class ComicCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class PictureCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class ChatCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    ends_on: date | None


class VideoUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    video_upload: str


class AudioUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    lyric: str
    is_limited: bool
    is_published: bool
    published_at: datetime


class HiresIn(BaseModel):
    price: int


class BlogUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    richtext: str
    paid_text: str
    price: int
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class ComicUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    pages: list[str]
    free_pages: int


class PictureUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    is_commercial: bool
    is_limited: bool
    is_published: bool
    published_at: datetime
    images: list[str]


class ChatUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    ends_on: date | None
    sale_ends_on: date | None
    is_limited: bool
    is_published: bool
    published_at: datetime


class BulkDeleteIn(BaseModel):
    ulids: list[str]


class MediaReadIn(BaseModel):
    ulid: str
    media_type: MediaType
    source: AnalyticsSource


class MediaWatchIn(BaseModel):
    ulid: str
    media_type: MediaType
    seconds: Annotated[int, Field(ge=0, le=60)]
    positions: Annotated[list[Annotated[int, Field(ge=0, lt=RETENTION_POSITIONS)]], Field(max_length=RETENTION_POSITIONS)]

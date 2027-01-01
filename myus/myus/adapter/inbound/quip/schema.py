from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from myus.domain.quip.validation import QUIP_TEXT_MAX, QUIP_TEXT_RAW_MAX
from ..common.schema import Limit, Offset
from ..user.schema import AuthorOut


class QuipCreateIn(BaseModel):
    channel_ulid: str
    parent_ulid: str
    text: str = Field(max_length=QUIP_TEXT_RAW_MAX)


class QuipUpdateIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(max_length=QUIP_TEXT_RAW_MAX)


class QuipNoteIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=QUIP_TEXT_MAX)


class QuipListIn(BaseModel):
    author: str = ""
    channel: str = ""
    parent: str = ""
    hashtag: str = ""
    search: str = ""
    limit: Limit = 20
    offset: Offset = 0


class QuipTimelineIn(BaseModel):
    limit: Limit = 20
    offset: Offset = 0


class QuipImageOut(BaseModel):
    thumbnail: str
    image: str
    width: int
    height: int


class QuipNoteOut(BaseModel):
    ulid: str
    text: str
    created_at: datetime


class QuipChannelOut(BaseModel):
    ulid: str
    avatar: str
    name: str


class QuipOut(BaseModel):
    ulid: str
    parent_ulid: str | None
    text: str
    like_count: int
    repost_count: int
    reply_count: int
    is_like: bool
    is_repost: bool
    is_bookmark: bool
    reposted_at: datetime | None
    edited_at: datetime | None
    pinned_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author: AuthorOut
    images: list[QuipImageOut]
    notes: list[QuipNoteOut]
    channel: QuipChannelOut | None
    reposter: AuthorOut | None


class QuipHashtagTrendOut(BaseModel):
    name: str
    count: int


class QuipRepostOut(BaseModel):
    repost_count: int
    is_repost: bool


class QuipPinOut(BaseModel):
    is_pinned: bool


class QuipBookmarkOut(BaseModel):
    is_bookmark: bool

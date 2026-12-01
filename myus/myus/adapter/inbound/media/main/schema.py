from datetime import datetime
from pydantic import BaseModel
from ..metadata.category.schema import CategoryOut
from ..metadata.hashtag.schema import HashtagOut
from ...channel.schema import ChannelOut
from ...user.schema import MediaUserOut


class BulkDeleteIn(BaseModel):
    ulids: list[str]


class MediaCreateOut(BaseModel):
    ulid: str


class MediaOut(BaseModel):
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelOut
    category: CategoryOut


class MediaDetailOut(BaseModel):
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelOut
    mediaUser: MediaUserOut
    hashtags: list[HashtagOut]


class MediaSeriesOut[T](BaseModel):
    ulid: str
    title: str
    items: list[T]

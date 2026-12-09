from dataclasses import dataclass
from datetime import date, datetime
from ...category.data import CategoryData
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class ChatData:
    id: int
    ulid: str
    title: str
    content: str
    thumbnail: str
    ends_on: date | None
    sale_ends_on: date | None
    view_count: int
    like_count: int
    thread_count: int
    joined_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    category: CategoryData
    hashtags: list[HashtagData]

from dataclasses import dataclass
from datetime import date, datetime
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class ChatData:
    id: int
    ulid: str
    title: str
    content: str
    read: int
    like: int
    period: date | None
    sale_period: date | None
    is_published: bool
    published_at: datetime
    thread_count: int
    joined_count: int
    category_ulid: str
    channel: ChannelData
    hashtags: list[HashtagData]
    created_at: datetime
    updated_at: datetime

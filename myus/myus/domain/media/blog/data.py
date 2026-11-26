from dataclasses import dataclass
from datetime import datetime
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class BlogData:
    id: int
    ulid: str
    title: str
    content: str
    richtext: str
    paid_text: str
    image: str
    read: int
    like: int
    is_published: bool
    published_at: datetime
    is_promotion: bool
    category_ulid: str
    channel: ChannelData
    hashtags: list[HashtagData]
    created_at: datetime
    updated_at: datetime

from dataclasses import dataclass
from datetime import datetime
from ...category.data import CategoryData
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
    thumbnail: str
    is_promotion: bool
    view_count: int
    like_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    category: CategoryData
    hashtags: list[HashtagData]

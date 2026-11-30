from dataclasses import dataclass
from datetime import datetime
from ...category.data import CategoryData
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class PictureImageData:
    id: int
    image: str
    format: str
    width: int
    height: int


@dataclass(frozen=True, slots=True)
class PictureData:
    id: int
    ulid: str
    title: str
    content: str
    image: str
    is_commercial: bool
    view_count: int
    like_count: int
    is_member_only: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    category: CategoryData
    images: list[PictureImageData]
    hashtags: list[HashtagData]

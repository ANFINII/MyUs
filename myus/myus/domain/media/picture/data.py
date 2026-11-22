from dataclasses import dataclass
from datetime import datetime
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class PictureImageData:
    id: int
    image: str
    original: str
    width: int
    height: int
    size: int
    format: str


@dataclass(frozen=True, slots=True)
class PictureData:
    id: int
    ulid: str
    title: str
    content: str
    image: str
    commercial_use: bool
    read: int
    like: int
    publish: bool
    publish_at: datetime
    created: datetime
    updated: datetime
    category_ulid: str
    channel: ChannelData
    images: list[PictureImageData]
    hashtags: list[HashtagData]

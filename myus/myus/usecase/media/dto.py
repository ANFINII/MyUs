from dataclasses import dataclass
from datetime import datetime
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.audio.data import AudioData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.picture.data import PictureData
from myus.domain.media.video.data import VideoData
from myus.utils.enum.media import MediaPeriod, MediaType
from .collection.series.dto import MediaSeriesDTO
from ..user.dto import MediaUserDTO


@dataclass(frozen=True, slots=True)
class MediaFilterDTO:
    subscriber_id: int
    category_ulid: str
    period: MediaPeriod | None
    is_paid: bool | None
    is_limited: bool | None


@dataclass(frozen=True, slots=True)
class HomeDTO:
    videos: list[VideoData]
    audios: list[AudioData]
    blogs: list[BlogData]
    comics: list[ComicData]
    pictures: list[PictureData]
    chats: list[ChatData]


@dataclass(frozen=True, slots=True)
class RankingDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    purchase_count: int
    channel: ChannelData


@dataclass(frozen=True, slots=True)
class WatchHistoryDTO:
    id: int
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str
    watched_at: datetime


@dataclass(frozen=True, slots=True)
class MediaLinkDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str


@dataclass(frozen=True, slots=True)
class MediaCreateDTO:
    ulid: str


@dataclass(frozen=True, slots=True)
class MediaDetailDTO:
    id: int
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
    channel: ChannelData
    category: CategoryData
    mediaUser: MediaUserDTO
    hashtags: list[HashtagData]
    series: MediaSeriesDTO

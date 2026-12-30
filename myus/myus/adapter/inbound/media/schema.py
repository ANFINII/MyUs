from pydantic import BaseModel
from myus.utils.enum.analytics import AnalyticsSource
from myus.utils.enum.media import MediaType, RankingPeriod
from .main.audio.schema import AudioOut
from .main.blog.schema import BlogOut
from .main.chat.schema import ChatOut
from .main.comic.schema import ComicOut
from .main.picture.schema import PictureOut
from .main.video.schema import VideoOut
from ..channel.schema import ChannelOut


class MediaViewIn(BaseModel):
    ulid: str
    media_type: MediaType
    source: AnalyticsSource


class MediaViewOut(BaseModel):
    view_count: int


class MediaLinkOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str


class HomeOut(BaseModel):
    videos: list[VideoOut]
    audios: list[AudioOut]
    blogs: list[BlogOut]
    comics: list[ComicOut]
    pictures: list[PictureOut]
    chats: list[ChatOut]


class RankingIn(BaseModel):
    period: RankingPeriod = RankingPeriod.WEEKLY
    media_type: MediaType | None = None


class RankingOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    purchase_count: int
    channel: ChannelOut

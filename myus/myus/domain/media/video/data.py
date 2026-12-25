from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import EncodeStatus, LiveStatus, VideoType
from ...category.data import CategoryData
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class VideoLiveStateData:
    status: LiveStatus
    viewer_count: int
    starts_at: datetime


@dataclass(frozen=True, slots=True)
class VideoData:
    id: int
    ulid: str
    title: str
    content: str
    type: VideoType
    thumbnail: str
    video: str
    convert: str
    encode_status: EncodeStatus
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
    live: VideoLiveStateData | None

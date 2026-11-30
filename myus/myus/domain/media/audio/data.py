from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import EncodeStatus
from ...category.data import CategoryData
from ...channel.data import ChannelData
from ...hashtag.data import HashtagData


@dataclass(frozen=True, slots=True)
class HiresData:
    id: int
    file: str
    sample_rate: int
    bit_depth: int


@dataclass(frozen=True, slots=True)
class AudioData:
    id: int
    ulid: str
    title: str
    content: str
    lyric: str
    image: str
    audio: str
    gain: float
    encode_status: EncodeStatus
    view_count: int
    like_count: int
    is_member_only: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    category: CategoryData
    hashtags: list[HashtagData]
    hires: HiresData | None

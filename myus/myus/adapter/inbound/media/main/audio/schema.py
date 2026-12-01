from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import EncodeStatus
from ..schema import MediaOut, MediaDetailOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class AudioCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    lyric: str


class AudioUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    lyric: str
    is_limited: bool
    is_published: bool
    published_at: datetime


class HiresIn(BaseModel):
    price: int


class HiresUrlOut(BaseModel):
    url: str


class HiresOut(BaseModel):
    sample_rate: int
    bit_depth: int


class AudioOut(MediaOut):
    lyric: str
    image: str
    audio: str
    gain: float
    encode_status: EncodeStatus
    hires: HiresOut | None
    product: ProductOut | None


class AudioListOut(BaseModel):
    items: list[AudioOut]
    total: int


class AudioDetailOut(MediaDetailOut):
    lyric: str
    image: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentOut]
    hires: HiresOut | None
    product: ProductOut | None


class AudioSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[AudioOut]


class AudioDetailsOut(BaseModel):
    detail: AudioDetailOut
    list: list[AudioOut]
    series: AudioSeriesOut

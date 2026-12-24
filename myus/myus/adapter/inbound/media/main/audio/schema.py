from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import EncodeStatus
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class AudioCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    lyric: str
    price: int
    is_limited: bool
    is_published: bool
    published_at: datetime


class AudioUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    lyric: str
    price: int
    sale_status: SaleStatus
    is_limited: bool
    is_published: bool
    published_at: datetime


class HiresListOut(BaseModel):
    ulids: list[str]


class HiresUrlOut(BaseModel):
    url: str


class HiresOut(BaseModel):
    sample_rate: int
    bit_depth: int


class AudioOut(MediaOut):
    lyric: str
    thumbnail: str
    audio: str
    gain: float
    encode_status: EncodeStatus
    hires: HiresOut | None
    product: ProductOut | None


class AudioListOut(BaseModel):
    total: int
    items: list[AudioOut]


class AudioDetailOut(MediaDetailOut):
    lyric: str
    thumbnail: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentOut]
    hires: HiresOut | None
    product: ProductOut | None


class AudioDetailsOut(BaseModel):
    detail: AudioDetailOut
    list: list[AudioOut]
    series: MediaSeriesOut[AudioOut]

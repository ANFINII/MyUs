from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.audio.data import HiresData
from myus.domain.product.data import ProductData
from myus.utils.enum.payment import SaleStatus
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class AudioCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    lyric: str
    price: int
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class AudioUpdateDTO:
    category_ulid: str
    title: str
    content: str
    lyric: str
    price: int
    sale_status: SaleStatus
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class AudioDetailDTO(MediaDetailDTO):
    lyric: str
    thumbnail: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentDTO]
    hires: HiresData | None
    product: ProductData | None

from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.audio.data import HiresData
from myus.domain.payment.product.data import ProductData
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class AudioCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    lyric: str
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class AudioUpdateDTO:
    category_ulid: str
    title: str
    content: str
    lyric: str
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class AudioDetailDTO(MediaDetailDTO):
    lyric: str
    image: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentDTO]
    hires: HiresData | None
    product: ProductData | None

from dataclasses import dataclass
from datetime import date, datetime
from myus.domain.product.data import ProductData
from myus.utils.enum.payment import SaleStatus
from ...dto import MediaDetailDTO
from ...interaction.message.dto import MessageDTO


@dataclass(frozen=True, slots=True)
class ChatCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    price: int
    ends_on: date | None
    sale_ends_on: date | None
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class ChatUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    sale_status: SaleStatus
    ends_on: date | None
    sale_ends_on: date | None
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class ChatDetailDTO(MediaDetailDTO):
    thumbnail: str
    thread_count: int
    joined_count: int
    is_purchased: bool
    ends_on: date | None
    sale_ends_on: date | None
    expires_at: datetime | None
    messages: list[MessageDTO]
    product: ProductData | None

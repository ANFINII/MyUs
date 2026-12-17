from datetime import date, datetime
from pydantic import BaseModel
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.message.schema import MessageOut
from ....common.schema import FormDate, Title
from ....payment.schema import ProductOut


class ChatCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    price: int
    ends_on: FormDate
    sale_ends_on: FormDate
    is_limited: bool
    is_published: bool
    published_at: datetime


class ChatUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    sale_status: SaleStatus
    ends_on: FormDate
    sale_ends_on: FormDate
    is_limited: bool
    is_published: bool
    published_at: datetime


class ChatOut(MediaOut):
    thumbnail: str
    thread_count: int
    joined_count: int
    ends_on: date | None
    sale_ends_on: date | None
    product: ProductOut | None


class ChatListOut(BaseModel):
    total: int
    items: list[ChatOut]


class ChatDetailOut(MediaDetailOut):
    thumbnail: str
    thread_count: int
    joined_count: int
    is_purchased: bool
    ends_on: date | None
    sale_ends_on: date | None
    expires_at: datetime | None
    messages: list[MessageOut]
    product: ProductOut | None


class ChatDetailsOut(BaseModel):
    detail: ChatDetailOut
    list: list[ChatOut]
    series: MediaSeriesOut[ChatOut]

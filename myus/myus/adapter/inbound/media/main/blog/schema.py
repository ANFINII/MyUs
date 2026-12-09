from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class BlogCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    richtext: str
    paid_text: str
    price: int
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class BlogUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    richtext: str
    paid_text: str
    price: int
    sale_status: SaleStatus
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class BlogOut(MediaOut):
    richtext: str
    paid_text: str
    thumbnail: str
    is_promotion: bool
    product: ProductOut | None


class BlogListOut(BaseModel):
    total: int
    items: list[BlogOut]


class BlogDetailOut(MediaDetailOut):
    richtext: str
    paid_text: str
    thumbnail: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentOut]
    product: ProductOut | None


class BlogDetailsOut(BaseModel):
    detail: BlogDetailOut
    list: list[BlogOut]
    series: MediaSeriesOut[BlogOut]

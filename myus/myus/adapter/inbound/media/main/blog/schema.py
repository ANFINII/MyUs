from datetime import datetime
from pydantic import BaseModel
from ..schema import MediaOut, MediaDetailOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class BlogCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    richtext: str
    paid_text: str
    price: int


class BlogUpdateIn(BaseModel):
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


class BlogOut(MediaOut):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    product: ProductOut | None


class BlogListOut(BaseModel):
    items: list[BlogOut]
    total: int


class BlogDetailOut(MediaDetailOut):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentOut]
    product: ProductOut | None


class BlogSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[BlogOut]


class BlogDetailsOut(BaseModel):
    detail: BlogDetailOut
    list: list[BlogOut]
    series: BlogSeriesOut

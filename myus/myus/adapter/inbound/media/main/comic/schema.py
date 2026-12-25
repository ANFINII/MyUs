from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class ComicCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    price: int
    free_pages: int
    is_limited: bool
    is_published: bool
    published_at: datetime


class ComicUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    sale_status: SaleStatus
    free_pages: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    pages: list[str]


class ComicPageOut(BaseModel):
    path: str
    url: str


class ComicOut(MediaOut):
    thumbnail: str
    free_pages: int
    pages: list[ComicPageOut]
    product: ProductOut | None


class ComicListOut(BaseModel):
    total: int
    items: list[ComicOut]


class ComicDetailOut(MediaDetailOut):
    thumbnail: str
    small_thumbnail: str
    page_count: int
    is_purchased: bool
    pages: list[str]
    page_thumbnails: list[str]
    comments: list[CommentOut]
    product: ProductOut | None


class ComicDetailsOut(BaseModel):
    detail: ComicDetailOut
    list: list[ComicOut]
    series: MediaSeriesOut[ComicOut]

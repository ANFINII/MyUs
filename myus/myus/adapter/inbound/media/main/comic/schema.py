from datetime import datetime
from pydantic import BaseModel
from ..schema import MediaOut, MediaDetailOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class ComicCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class ComicUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    pages: list[str]
    free_pages: int


class ComicPageOut(BaseModel):
    path: str
    url: str


class ComicOut(MediaOut):
    image: str
    free_pages: int
    pages: list[ComicPageOut]
    product: ProductOut | None


class ComicListOut(BaseModel):
    items: list[ComicOut]
    total: int


class ComicDetailOut(MediaDetailOut):
    image: str
    page_count: int
    is_purchased: bool
    pages: list[str]
    comments: list[CommentOut]
    product: ProductOut | None


class ComicSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[ComicOut]


class ComicDetailsOut(BaseModel):
    detail: ComicDetailOut
    list: list[ComicOut]
    series: ComicSeriesOut

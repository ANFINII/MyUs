from datetime import datetime
from pydantic import BaseModel
from ..schema import MediaOut, MediaDetailOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class PictureCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class PictureUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    is_commercial: bool
    is_limited: bool
    is_published: bool
    published_at: datetime
    images: list[str]


class PictureUrlOut(BaseModel):
    urls: list[str]


class PictureImageOut(BaseModel):
    path: str
    url: str
    format: str
    width: int
    height: int


class PictureOut(MediaOut):
    image: str
    is_commercial: bool
    images: list[PictureImageOut]
    product: ProductOut | None


class PictureListOut(BaseModel):
    items: list[PictureOut]
    total: int


class PictureDetailOut(MediaDetailOut):
    image: str
    is_commercial: bool
    is_purchased: bool
    images: list[PictureImageOut]
    comments: list[CommentOut]
    product: ProductOut | None


class PictureSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[PictureOut]


class PictureDetailsOut(BaseModel):
    detail: PictureDetailOut
    list: list[PictureOut]
    series: PictureSeriesOut

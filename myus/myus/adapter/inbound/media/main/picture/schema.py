from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


class PictureCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    price: int
    is_commercial: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


class PictureUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    sale_status: SaleStatus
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
    thumbnail: str
    format: str
    width: int
    height: int


class PictureOut(MediaOut):
    thumbnail: str
    is_commercial: bool
    images: list[PictureImageOut]
    product: ProductOut | None


class PictureListOut(BaseModel):
    total: int
    items: list[PictureOut]


class PictureDetailOut(MediaDetailOut):
    thumbnail: str
    small_thumbnail: str
    is_commercial: bool
    is_purchased: bool
    images: list[PictureImageOut]
    comments: list[CommentOut]
    product: ProductOut | None


class PictureDetailsOut(BaseModel):
    detail: PictureDetailOut
    list: list[PictureOut]
    series: MediaSeriesOut[PictureOut]

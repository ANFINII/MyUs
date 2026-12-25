from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.picture.data import PictureImageData
from myus.domain.product.data import ProductData
from myus.utils.enum.payment import SaleStatus
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class PictureCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    price: int
    is_commercial: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class PictureUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    sale_status: SaleStatus
    is_commercial: bool
    is_limited: bool
    is_published: bool
    published_at: datetime
    images: list[str]


@dataclass(frozen=True, slots=True)
class PictureDetailDTO(MediaDetailDTO):
    thumbnail: str
    small_thumbnail: str
    is_commercial: bool
    is_purchased: bool
    images: list[PictureImageData]
    comments: list[CommentDTO]
    product: ProductData | None

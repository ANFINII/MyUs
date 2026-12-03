from dataclasses import dataclass
from datetime import datetime
from myus.domain.payment.product.data import ProductData
from myus.utils.enum.payment import SaleStatus
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class BlogCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    richtext: str
    paid_text: str
    price: int
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class BlogUpdateDTO:
    category_ulid: str
    title: str
    content: str
    richtext: str
    paid_text: str
    price: int
    sale_status: SaleStatus
    is_promotion: bool
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class BlogDetailDTO(MediaDetailDTO):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentDTO]
    product: ProductData | None

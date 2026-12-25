from dataclasses import dataclass
from datetime import datetime
from myus.domain.product.data import ProductData
from myus.utils.enum.payment import SaleStatus
from ...dto import MediaDetailDTO
from ...interaction.comment.dto import CommentDTO


@dataclass(frozen=True, slots=True)
class ComicCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    price: int
    free_pages: int
    is_limited: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class ComicUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    sale_status: SaleStatus
    free_pages: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    pages: list[str]


@dataclass(frozen=True, slots=True)
class ComicDetailDTO(MediaDetailDTO):
    thumbnail: str
    small_thumbnail: str
    page_count: int
    is_purchased: bool
    pages: list[str]
    page_thumbnails: list[str]
    comments: list[CommentDTO]
    product: ProductData | None

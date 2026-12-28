from dataclasses import dataclass
from datetime import datetime
from myus.domain.product.data import ProductData
from myus.utils.enum.ai import AiBlogEditKind, AiBlogWriteMode, AiProvider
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
    paid_text_count: int
    paid_image_count: int
    thumbnail: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentDTO]
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class BlogAiEditDTO:
    kind: AiBlogEditKind
    before: str
    after: str
    reason: str


@dataclass(frozen=True, slots=True)
class BlogAiProofreadDTO:
    provider: AiProvider
    model: str
    edits: list[BlogAiEditDTO]


@dataclass(frozen=True, slots=True)
class BlogAiFormatDTO:
    provider: AiProvider
    model: str
    html: str
    changes: list[str]


@dataclass(frozen=True, slots=True)
class BlogAiDesignDTO:
    provider: AiProvider
    model: str
    html: str
    changes: list[str]


@dataclass(frozen=True, slots=True)
class BlogAiTitleDTO:
    provider: AiProvider
    model: str
    titles: list[str]
    content: str


@dataclass(frozen=True, slots=True)
class BlogAiWriteDTO:
    provider: AiProvider
    model: str
    mode: AiBlogWriteMode
    html: str

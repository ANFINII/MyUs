from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.ai import AiBlogDesignKind, AiBlogDesignMood, AiBlogEditKind, AiBlogFormatKind, AiBlogWriteMode, AiProvider
from myus.utils.enum.payment import SaleStatus
from ..schema import MediaOut, MediaDetailOut, MediaSeriesOut
from ...interaction.comment.schema import CommentOut
from ....common.schema import Title
from ....payment.schema import ProductOut


BLOG_AI_HTML_MAX = 100000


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
    paid_text_count: int
    paid_image_count: int
    thumbnail: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentOut]
    product: ProductOut | None


class BlogDetailsOut(BaseModel):
    detail: BlogDetailOut
    list: list[BlogOut]
    series: MediaSeriesOut[BlogOut]


class BlogAiProofreadIn(BaseModel):
    html: Annotated[str, Field(min_length=1, max_length=BLOG_AI_HTML_MAX)]
    instruction: Annotated[str, Field(max_length=500)]
    provider: AiProvider | None = None


class BlogAiEditOut(BaseModel):
    kind: AiBlogEditKind
    before: str
    after: str
    reason: str


class BlogAiProofreadOut(BaseModel):
    provider: AiProvider
    model: str
    edits: list[BlogAiEditOut]


class BlogAiFormatIn(BaseModel):
    html: Annotated[str, Field(min_length=1, max_length=BLOG_AI_HTML_MAX)]
    kinds: Annotated[list[AiBlogFormatKind], Field(min_length=1)]
    is_text_keep: bool
    instruction: Annotated[str, Field(max_length=500)]
    provider: AiProvider | None = None


class BlogAiFormatOut(BaseModel):
    provider: AiProvider
    model: str
    html: str
    changes: list[str]


class BlogAiDesignIn(BaseModel):
    html: Annotated[str, Field(min_length=1, max_length=BLOG_AI_HTML_MAX)]
    color: Annotated[str, Field(pattern=r"^(#[0-9a-fA-F]{6}|rgb\(\d{1,3}, \d{1,3}, \d{1,3}\))$")]
    mood: AiBlogDesignMood
    kinds: Annotated[list[AiBlogDesignKind], Field(min_length=1)]
    instruction: Annotated[str, Field(max_length=500)]
    provider: AiProvider | None = None


class BlogAiDesignOut(BaseModel):
    provider: AiProvider
    model: str
    html: str
    changes: list[str]


class BlogAiFixIn(BaseModel):
    html: Annotated[str, Field(min_length=1, max_length=BLOG_AI_HTML_MAX)]
    instruction: Annotated[str, Field(min_length=1, max_length=500)]
    provider: AiProvider | None = None


class BlogAiFixOut(BaseModel):
    provider: AiProvider
    model: str
    html: str


class BlogAiWriteIn(BaseModel):
    html: Annotated[str, Field(max_length=BLOG_AI_HTML_MAX)]
    context: Annotated[str, Field(max_length=BLOG_AI_HTML_MAX)]
    instruction: Annotated[str, Field(min_length=1, max_length=500)]
    provider: AiProvider | None = None


class BlogAiWriteOut(BaseModel):
    provider: AiProvider
    model: str
    mode: AiBlogWriteMode
    html: str

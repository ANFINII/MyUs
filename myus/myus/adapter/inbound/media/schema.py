from datetime import date, datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.analytics.interface import RETENTION_POSITIONS
from myus.utils.enum.analytics import AnalyticsSource
from myus.utils.enum.media import MediaType, EncodeStatus
from ..channel.schema import ChannelOut
from ..common.schema import Title
from ..interaction.comment.schema import CommentOut
from ..interaction.message.schema import MessageOut
from ..metadata.category.schema import CategoryOut
from ..metadata.hashtag.schema import HashtagOut
from ..payment.schema import ProductOut
from ..user.schema import MediaUserOut


class VideoCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    title: Title
    content: str
    video_upload: str


class VideoUploadCreateIn(BaseModel):
    channel_ulid: str
    filename: str
    content_type: str
    size: int


class VideoUploadPartIn(BaseModel):
    token: str
    part_numbers: list[int]


class UploadPartIn(BaseModel):
    part_number: int
    etag: str


class VideoUploadCompleteIn(BaseModel):
    token: str
    parts: list[UploadPartIn]


class AudioCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    lyric: str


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


class ComicCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class PictureCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str


class ChatCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    title: Title
    content: str
    ends_on: date | None


class VideoUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    video_upload: str


class AudioUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    lyric: str
    is_limited: bool
    is_published: bool
    published_at: datetime


class HiresIn(BaseModel):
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


class ChatUpdateIn(BaseModel):
    category_ulid: str
    title: Title
    content: str
    price: int
    ends_on: date | None
    sale_ends_on: date | None
    is_limited: bool
    is_published: bool
    published_at: datetime


class BulkDeleteIn(BaseModel):
    ulids: list[str]


class MediaViewIn(BaseModel):
    ulid: str
    media_type: MediaType
    source: AnalyticsSource


class MediaWatchIn(BaseModel):
    ulid: str
    media_type: MediaType
    seconds: Annotated[int, Field(ge=0, le=60)]
    positions: Annotated[list[Annotated[int, Field(ge=0, lt=RETENTION_POSITIONS)]], Field(max_length=RETENTION_POSITIONS)]


class MediaCreateOut(BaseModel):
    ulid: str


class VideoUploadOut(BaseModel):
    token: str
    part_size: int
    part_count: int


class VideoUploadPartOut(BaseModel):
    urls: list[str]


class MediaViewOut(BaseModel):
    view_count: int


class HiresUrlOut(BaseModel):
    url: str


class PictureUrlOut(BaseModel):
    urls: list[str]


class MediaOut(BaseModel):
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelOut
    category: CategoryOut


class MediaDetailOut(BaseModel):
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_limited: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelOut
    mediaUser: MediaUserOut
    hashtags: list[HashtagOut]


class VideoOut(MediaOut):
    image: str
    video: str
    convert: str
    encode_status: EncodeStatus
    is_ad_shown: bool


class HiresOut(BaseModel):
    sample_rate: int
    bit_depth: int


class AudioOut(MediaOut):
    lyric: str
    image: str
    audio: str
    gain: float
    encode_status: EncodeStatus
    hires: HiresOut | None
    product: ProductOut | None


class BlogOut(MediaOut):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    product: ProductOut | None


class ComicPageOut(BaseModel):
    path: str
    url: str


class ComicOut(MediaOut):
    image: str
    free_pages: int
    pages: list[ComicPageOut]
    product: ProductOut | None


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


class ChatOut(MediaOut):
    thread_count: int
    joined_count: int
    ends_on: date | None
    sale_ends_on: date | None
    product: ProductOut | None


class VideoListOut(BaseModel):
    items: list[VideoOut]
    total: int


class AudioListOut(BaseModel):
    items: list[AudioOut]
    total: int


class BlogListOut(BaseModel):
    items: list[BlogOut]
    total: int


class ComicListOut(BaseModel):
    items: list[ComicOut]
    total: int


class PictureListOut(BaseModel):
    items: list[PictureOut]
    total: int


class ChatListOut(BaseModel):
    items: list[ChatOut]
    total: int


class HomeOut(BaseModel):
    videos: list[VideoOut]
    audios: list[AudioOut]
    blogs: list[BlogOut]
    comics: list[ComicOut]
    pictures: list[PictureOut]
    chats: list[ChatOut]


class VideoDetailOut(MediaDetailOut):
    image: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentOut]


class AudioDetailOut(MediaDetailOut):
    lyric: str
    image: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentOut]
    hires: HiresOut | None
    product: ProductOut | None


class BlogDetailOut(MediaDetailOut):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentOut]
    product: ProductOut | None


class ComicDetailOut(MediaDetailOut):
    image: str
    page_count: int
    is_purchased: bool
    pages: list[str]
    comments: list[CommentOut]
    product: ProductOut | None


class PictureDetailOut(MediaDetailOut):
    image: str
    is_commercial: bool
    is_purchased: bool
    images: list[PictureImageOut]
    comments: list[CommentOut]
    product: ProductOut | None


class ChatDetailOut(MediaDetailOut):
    thread_count: int
    joined_count: int
    is_purchased: bool
    ends_on: date | None
    sale_ends_on: date | None
    expires_at: datetime | None
    messages: list[MessageOut]
    product: ProductOut | None


class VideoSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[VideoOut]


class VideoDetailsOut(BaseModel):
    detail: VideoDetailOut
    list: list[VideoOut]
    series: VideoSeriesOut


class AudioSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[AudioOut]


class AudioDetailsOut(BaseModel):
    detail: AudioDetailOut
    list: list[AudioOut]
    series: AudioSeriesOut


class BlogSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[BlogOut]


class BlogDetailsOut(BaseModel):
    detail: BlogDetailOut
    list: list[BlogOut]
    series: BlogSeriesOut


class ComicSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[ComicOut]


class ComicDetailsOut(BaseModel):
    detail: ComicDetailOut
    list: list[ComicOut]
    series: ComicSeriesOut


class PictureSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[PictureOut]


class PictureDetailsOut(BaseModel):
    detail: PictureDetailOut
    list: list[PictureOut]
    series: PictureSeriesOut


class ChatSeriesOut(BaseModel):
    ulid: str
    title: str
    items: list[ChatOut]


class ChatDetailsOut(BaseModel):
    detail: ChatDetailOut
    list: list[ChatOut]
    series: ChatSeriesOut

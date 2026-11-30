from dataclasses import dataclass
from datetime import date, datetime
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.video.data import VideoData
from myus.domain.payment.product.data import ProductData
from myus.utils.constants.upload import UploadPartData
from .comment import CommentDTO
from .message import MessageDTO
from .series import MediaSeriesDTO
from .user import MediaUserDTO


@dataclass(frozen=True, slots=True)
class HomeDTO:
    videos: list[VideoData]
    audios: list[AudioData]
    blogs: list[BlogData]
    comics: list[ComicData]
    pictures: list[PictureData]
    chats: list[ChatData]


@dataclass(frozen=True, slots=True)
class MediaCreateDTO:
    ulid: str


@dataclass(frozen=True, slots=True)
class MediaDetailDTO:
    id: int
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_member_only: bool
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    mediaUser: MediaUserDTO
    hashtags: list[HashtagData]
    series: MediaSeriesDTO


@dataclass(frozen=True, slots=True)
class VideoDetailDTO(MediaDetailDTO):
    image: str
    video: str
    convert: str
    is_ad_shown: bool
    comments: list[CommentDTO]


@dataclass(frozen=True, slots=True)
class AudioDetailDTO(MediaDetailDTO):
    lyric: str
    image: str
    audio: str
    gain: float
    is_purchased: bool
    comments: list[CommentDTO]
    hires: HiresData | None
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class BlogDetailDTO(MediaDetailDTO):
    richtext: str
    paid_text: str
    image: str
    is_promotion: bool
    is_purchased: bool
    comments: list[CommentDTO]
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class ComicDetailDTO(MediaDetailDTO):
    image: str
    page_count: int
    is_purchased: bool
    pages: list[str]
    comments: list[CommentDTO]
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class PictureDetailDTO(MediaDetailDTO):
    image: str
    is_commercial: bool
    is_purchased: bool
    images: list[PictureImageData]
    comments: list[CommentDTO]
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class ChatDetailDTO(MediaDetailDTO):
    thread_count: int
    joined_count: int
    is_purchased: bool
    ends_on: date | None
    sale_ends_on: date | None
    expires_at: datetime | None
    messages: list[MessageDTO]
    product: ProductData | None


@dataclass(frozen=True, slots=True)
class VideoCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    title: str
    content: str
    video_upload: str


@dataclass(frozen=True, slots=True)
class VideoUploadDTO:
    channel_ulid: str
    filename: str
    content_type: str
    size: int


@dataclass(frozen=True, slots=True)
class VideoUploadStartDTO:
    token: str
    part_size: int
    part_count: int


@dataclass(frozen=True, slots=True)
class VideoUploadPartDTO:
    token: str
    part_numbers: list[int]


@dataclass(frozen=True, slots=True)
class VideoUploadCompleteDTO:
    token: str
    parts: list[UploadPartData]


@dataclass(frozen=True, slots=True)
class AudioCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    title: str
    content: str
    lyric: str


@dataclass(frozen=True, slots=True)
class BlogCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_promotion: bool
    is_member_only: bool
    is_published: bool
    published_at: datetime
    title: str
    content: str
    richtext: str
    paid_text: str
    price: int


@dataclass(frozen=True, slots=True)
class ComicCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    title: str
    content: str


@dataclass(frozen=True, slots=True)
class PictureCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    title: str
    content: str


@dataclass(frozen=True, slots=True)
class ChatCreateDTO:
    channel_ulid: str
    category_ulid: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    title: str
    content: str
    ends_on: date | None


@dataclass(frozen=True, slots=True)
class VideoUpdateDTO:
    category_ulid: str
    title: str
    content: str
    is_member_only: bool
    is_published: bool
    published_at: datetime
    is_ad_shown: bool
    video_upload: str


@dataclass(frozen=True, slots=True)
class AudioUpdateDTO:
    category_ulid: str
    title: str
    content: str
    lyric: str
    is_member_only: bool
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
    is_promotion: bool
    is_member_only: bool
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class ComicUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    is_member_only: bool
    is_published: bool
    published_at: datetime
    pages: list[str]
    free_pages: int


@dataclass(frozen=True, slots=True)
class PictureUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    is_commercial: bool
    is_member_only: bool
    is_published: bool
    published_at: datetime
    images: list[str]


@dataclass(frozen=True, slots=True)
class ChatUpdateDTO:
    category_ulid: str
    title: str
    content: str
    price: int
    ends_on: date | None
    sale_ends_on: date | None
    is_member_only: bool
    is_published: bool
    published_at: datetime

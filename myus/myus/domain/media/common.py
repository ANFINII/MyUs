from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto
from myus.utils.enum.media import EncodeStatus, VideoType


MEDIA_PAGE_SIZE = 50
MEDIA_TITLE_MAX = 100
MEDIA_HASHTAG_MAX = 20


class SortType(Enum):
    ID = auto()
    TITLE = auto()
    VIEW_COUNT = auto()
    LIKE_COUNT = auto()
    THREAD_TOTAL = auto()
    JOINED_TOTAL = auto()
    ENDS_ON = auto()
    IS_PUBLISHED = auto()
    PUBLISHED_AT = auto()
    CREATED_AT = auto()
    SCORE = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    ids: list[int] = field(default_factory=list)
    ulids: list[str] = field(default_factory=list)
    exclude_id: int = 0
    type: VideoType | None = None
    is_paid: bool | None = None
    is_limited: bool | None = None
    is_published: bool | None = None
    is_published_setting: bool | None = None
    owner_id: int = 0
    channel_id: int = 0
    channel_ulid: str = ""
    category_id: int = 0
    category_ulid: str = ""
    subscriber_id: int = 0
    published_from: datetime | None = None
    is_trending: bool = False
    encode_status: EncodeStatus | None = None
    search: str = ""


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.ID
    user_id: int | None = None


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = MEDIA_PAGE_SIZE
    offset: int = 0

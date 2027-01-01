from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import QuipData, QuipHashtagTrendData


class SortType(Enum):
    CREATED_AT = auto()
    TRENDING = auto()
    BOOKMARKED = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    id: int = 0
    ulid: str = ""
    author_id: int = 0
    author_ids: list[int] = field(default_factory=list)
    channel_ids: list[int] = field(default_factory=list)
    parent_id: int = 0
    bookmark_user_id: int = 0
    hashtag: str = ""
    search: str = ""
    is_parent: bool | None = None
    is_pinned: bool | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    is_pinned_first: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class QuipInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[QuipData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[QuipData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def get_trend_hashtags(self, since: datetime, limit: int) -> Result[list[QuipHashtagTrendData], FatalError]:
        ...

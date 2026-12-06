from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType
from .data import AnalyticsData


ANALYTICS_WORK_LIMIT = 10
ANALYTICS_COMPARE_LIMIT = 5
ANALYTICS_COMPARE_DAYS = 28
ANALYTICS_POST_LIMIT = 10
ANALYTICS_VIEWER_OCCASIONAL_DAYS = 2
ANALYTICS_VIEWER_FREQUENT_DAYS = 4
ANALYTICS_VIEWER_AGES = [18, 25, 35, 45, 55]
ANALYTICS_VIEWER_AGE_MIN = 10
RETENTION_POSITIONS = 20
VIEW_HOURS = 24
IMPRESSION_ITEMS_MAX = 50


class SortType(Enum):
    ID = auto()
    PUBLISHED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    owner_id: int = 0
    channel_id: int = 0
    object_type: AnalyticsObjectType | None = None
    object_ids: list[int] = field(default_factory=list)
    is_deleted: bool | None = None
    published_from: datetime | None = None
    published_to: datetime | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AnalyticsInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AnalyticsData]) -> Result[list[int], FatalError]:
        ...

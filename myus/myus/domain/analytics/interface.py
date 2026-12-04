from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric
from .data import AnalyticsData, AnalyticsDailyData, AnalyticsDayTotalData, AnalyticsObjectTotalData, AnalyticsSourceTotalData


ANALYTICS_WORK_LIMIT = 10
RETENTION_POSITIONS = 20
IMPRESSION_ITEMS_MAX = 50


class SortType(Enum):
    ID = auto()


class DailySortType(Enum):
    COUNTED_ON = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    owner_id: int = 0
    channel_id: int = 0
    object_type: AnalyticsObjectType | None = None
    object_ids: list[int] = field(default_factory=list)


@dataclass(frozen=True, slots=True)
class DailyFilterOption:
    owner_id: int = 0
    object_id: int = 0
    object_types: list[AnalyticsObjectType] = field(default_factory=list)
    metrics: list[AnalyticsMetric] = field(default_factory=list)
    counted_from: date | None = None
    counted_to: date | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class DailySortOption:
    is_asc: bool = True
    sort_type: DailySortType = DailySortType.COUNTED_ON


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

    @abstractmethod
    def get_daily_ids(self, filter: DailyFilterOption, sort: DailySortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get_daily(self, ids: list[int]) -> Result[list[AnalyticsDailyData], FatalError]:
        ...

    @abstractmethod
    def sum_daily_by_day(self, filter: DailyFilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_daily_by_object(self, filter: DailyFilterOption, page: PageOption) -> Result[list[AnalyticsObjectTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_daily_by_source(self, filter: DailyFilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        ...

    @abstractmethod
    def save_daily(self, obj: AnalyticsDailyData) -> Result[None, FatalError]:
        ...

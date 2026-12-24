from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric
from ..data import AnalyticsDayTotalData
from .data import AnalyticsDailyData, AnalyticsObjectTotalData, AnalyticsPositionTotalData, AnalyticsSourceTotalData, AnalyticsSourceDayTotalData


class SortType(Enum):
    COUNTED_ON = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    owner_id: int = 0
    channel_id: int = 0
    object_id: int = 0
    object_types: list[AnalyticsObjectType] = field(default_factory=list)
    metrics: list[AnalyticsMetric] = field(default_factory=list)
    counted_from: date | None = None
    counted_to: date | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.COUNTED_ON


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AnalyticsDailyInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsDailyData], FatalError]:
        ...

    @abstractmethod
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_by_object(self, filter: FilterOption, page: PageOption) -> Result[list[AnalyticsObjectTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_by_position(self, filter: FilterOption) -> Result[list[AnalyticsPositionTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_by_source(self, filter: FilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        ...

    @abstractmethod
    def sum_by_source_day(self, filter: FilterOption) -> Result[list[AnalyticsSourceDayTotalData], FatalError]:
        ...

    @abstractmethod
    def save(self, obj: AnalyticsDailyData) -> Result[None, FatalError]:
        ...

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType
from ..data import AnalyticsDayTotalData
from .data import AnalyticsViewerBornTotalData, AnalyticsViewerData, AnalyticsViewerDaysTotalData


class SortType(Enum):
    ID = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    analytics_id: int = 0
    user_id: int = 0
    owner_id: int = 0
    object_type: AnalyticsObjectType | None = None
    viewed_on: date | None = None
    viewed_from: date | None = None
    viewed_to: date | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AnalyticsViewerInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsViewerData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AnalyticsViewerData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        ...

    @abstractmethod
    def count_by_days(self, filter: FilterOption) -> Result[list[AnalyticsViewerDaysTotalData], FatalError]:
        ...

    @abstractmethod
    def count_by_born_on(self, filter: FilterOption) -> Result[list[AnalyticsViewerBornTotalData], FatalError]:
        ...

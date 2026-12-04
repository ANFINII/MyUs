from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from ..data import AnalyticsDayTotalData
from .data import ChannelViewData


class SortType(Enum):
    ID = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    user_id: int = 0
    channel_id: int = 0
    owner_id: int = 0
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


class ChannelViewInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[ChannelViewData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[ChannelViewData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        ...

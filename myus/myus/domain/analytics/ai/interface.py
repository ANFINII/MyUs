from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsAiTarget
from .data import AnalyticsAiHistoryData


ANALYTICS_AI_HISTORY_MAX_COUNT = 50


class SortType(Enum):
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    user_id: int = 0
    target: AnalyticsAiTarget | None = None
    media_ulid: str = ""


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AnalyticsAiHistoryInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsAiHistoryData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AnalyticsAiHistoryData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

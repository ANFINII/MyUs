from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date
from myus.utils.common.result import FatalError, Result
from .data import LiveUsageData


@dataclass(frozen=True, slots=True)
class FilterOption:
    user_id: int = 0
    month_on: date | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class LiveUsageInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[LiveUsageData], FatalError]:
        ...

    @abstractmethod
    def save_amount(self, user_id: int, month_on: date, broadcast_seconds: int, viewer_seconds: int) -> Result[None, FatalError]:
        ...

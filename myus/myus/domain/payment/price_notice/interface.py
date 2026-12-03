from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import PriceNoticeData


class SortType(Enum):
    NOTIFIED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    subscription_id: int = 0
    price_id: int = 0


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.NOTIFIED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class PriceNoticeInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[PriceNoticeData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[PriceNoticeData]) -> Result[list[int], FatalError]:
        ...

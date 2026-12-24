from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import AdvertiseShareData


class SortType(Enum):
    MONTH = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    user_id: int = 0
    is_transferred: bool | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.MONTH


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AdvertiseShareInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseShareData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AdvertiseShareData]) -> Result[list[int], FatalError]:
        ...

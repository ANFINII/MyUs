from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import FollowData


class SortType(Enum):
    CREATED_AT = auto()
    FOLLOWER_COUNT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    follower_id: int = 0
    followee_id: int = 0
    is_active: bool | None = None
    is_mutual: bool = False
    search: str = ""


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class FollowInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[FollowData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[FollowData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        ...

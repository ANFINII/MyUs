from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import ChannelData


class SortType(Enum):
    ID = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    owner_id: int = 0
    is_default: bool | None = None
    is_archived: bool | None = None
    is_ad_shared: bool | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class ChannelInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[ChannelData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[ChannelData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def save_subscriber_count(self, id: int, subscriber_count: int) -> Result[None, FatalError]:
        ...

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.advertise import AdType, AdStatus
from .data import AdvertiseData


AD_PAGE_SIZE = 50


class SortType(Enum):
    ID = auto()
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    ulids: list[str] = field(default_factory=list)
    is_published: bool | None = None
    owner_id: int = 0
    search: str = ""
    advertise_type: AdType | None = None
    status: AdStatus | None = None
    ends_on: date | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AdvertiseInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AdvertiseData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        ...

    @abstractmethod
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        ...

    @abstractmethod
    def save_impression(self, media_id: int) -> Result[int, FatalError]:
        ...

    @abstractmethod
    def save_amount(self, obj: AdvertiseData, play_amount: int, click_amount: int) -> Result[bool, FatalError]:
        ...

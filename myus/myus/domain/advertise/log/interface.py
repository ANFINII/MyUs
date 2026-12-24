from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.advertise import AdLogSource, AdLogType
from .data import AdvertiseLogData


class SortType(Enum):
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    advertise_id: int = 0
    analytics_id: int = 0
    channel_id: int = 0
    user_id: int = 0
    type: AdLogType | None = None
    source: AdLogSource | None = None
    ip_address: str = ""
    is_charged: bool | None = None
    created_from: datetime | None = None
    created_to: datetime | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AdvertiseLogInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseLogData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AdvertiseLogData]) -> Result[list[int], FatalError]:
        ...

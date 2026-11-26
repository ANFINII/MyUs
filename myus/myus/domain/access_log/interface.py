from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.access_log import AccessType
from .data import AccessLogData


class SortType(Enum):
    UPDATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ip_address: str = ""
    type: AccessType | None = None
    type_id: int = 0
    updated_from: datetime | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.UPDATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class AccessLogInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[AccessLogData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[AccessLogData]) -> Result[list[int], FatalError]:
        ...

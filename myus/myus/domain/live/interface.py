from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from myus.utils.common.result import FatalError, Result
from .data import LiveData


@dataclass(frozen=True, slots=True)
class FilterOption:
    channel_arns: list[str] = field(default_factory=list)
    is_ended: bool | None = None
    is_archived: bool | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class LiveInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[LiveData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[LiveData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def save_checked_at(self, video_live_id: int, before: datetime | None, now: datetime) -> Result[bool, FatalError]:
        ...

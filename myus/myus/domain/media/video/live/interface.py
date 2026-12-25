from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from myus.utils.common.result import FatalError, Result
from .data import VideoLiveData


@dataclass(frozen=True, slots=True)
class FilterOption:
    video_ids: list[int] = field(default_factory=list)
    live_ids: list[int] = field(default_factory=list)


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class VideoLiveInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[VideoLiveData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[VideoLiveData]) -> Result[list[int], FatalError]:
        ...

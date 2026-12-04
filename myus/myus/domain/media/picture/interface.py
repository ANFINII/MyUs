from abc import ABC, abstractmethod
from myus.utils.common.result import FatalError, Result
from .data import PictureData
from ..common import FilterOption, PageOption, SortOption


class PictureInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[PictureData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[PictureData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def is_liked(self, media_id: int, user_id: int) -> Result[bool, FatalError]:
        ...

    @abstractmethod
    def save_like(self, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
        ...

    @abstractmethod
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        ...

    @abstractmethod
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        ...

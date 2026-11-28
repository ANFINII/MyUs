from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from .data import MessageData


class SortType(Enum):
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    chat_id: int = 0
    chat_ids: list[int] = field(default_factory=list)
    message_ulid: str = ""
    message_ulids: list[str] = field(default_factory=list)
    parent_ulid: str = ""
    author_id: int = 0
    is_parent: bool | None = True


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class MessageInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[MessageData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[MessageData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

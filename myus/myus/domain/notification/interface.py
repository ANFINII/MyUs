from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from .data import NotificationData


class SortType(Enum):
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    ids: list[int] = field(default_factory=list)
    type_no: NotificationTypeNo | None = None
    object_type: NotificationObjectType | None = None
    object_ids: list[int] = field(default_factory=list)
    sender_id: int = 0
    receiver_id: int = 0
    enabled_types: tuple[NotificationTypeNo, ...] = ()
    confirmed_user_id: int = 0
    exclude_user_id: int = 0
    created_after: datetime | None = None


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = False
    sort_type: SortType = SortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class NotificationInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[NotificationData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[NotificationData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def delete_by_user(self, ulid: str, user_id: int) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def confirm(self, ulid: str, user_id: int) -> Result[None, FatalError]:
        ...

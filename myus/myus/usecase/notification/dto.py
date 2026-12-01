from dataclasses import dataclass
from myus.domain.notification.data import NotificationContentData


@dataclass(frozen=True, slots=True)
class NotificationUserDTO:
    ulid: str
    avatar: str
    nickname: str


@dataclass(frozen=True, slots=True)
class NotificationItemDTO:
    ulid: str
    object_type: str
    type_no: int
    type_name: str
    is_confirmed: bool
    sender: NotificationUserDTO
    content_object: NotificationContentData
    receiver: NotificationUserDTO | None


@dataclass(frozen=True, slots=True)
class NotificationDTO:
    count: int
    items: list[NotificationItemDTO]

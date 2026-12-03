from dataclasses import dataclass
from myus.utils.enum.media import MediaType
from ..payment.data import MoneyData


@dataclass(frozen=True, slots=True)
class NotificationContentData:
    id: int
    ulid: str
    media_type: MediaType | None
    media_ulid: str
    thread_ulid: str
    title: str
    child_title: str
    text: str
    view_count: int
    price: MoneyData | None


@dataclass(frozen=True, slots=True)
class NotificationData:
    id: int
    ulid: str
    sender_id: int
    receiver_id: int
    object_type: str
    object_id: int
    type_no: int
    type_name: str
    content: NotificationContentData | None

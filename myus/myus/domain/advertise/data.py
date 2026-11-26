from dataclasses import dataclass
from datetime import date, datetime
from myus.utils.enum.advertise import AdvertiseType, AdvertiseStatus, AdvertiseFormat
from myus.utils.enum.i18n import Region
from ..payment.data import Money


@dataclass(frozen=True, slots=True)
class AdvertiseData:
    id: int
    ulid: str
    author_id: int
    transaction_id: int
    title: str
    url: str
    content: str
    image: str
    video: str
    view_count: int
    impression: int
    weeks: int
    price: Money
    type: AdvertiseType
    status: AdvertiseStatus
    format: AdvertiseFormat
    is_published: bool
    ends_on: date | None
    created_at: datetime
    updated_at: datetime
    regions: list[Region]

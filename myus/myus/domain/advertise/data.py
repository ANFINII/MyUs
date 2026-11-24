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
    title: str
    url: str
    content: str
    image: str
    video: str
    read: int
    type: AdvertiseType
    status: AdvertiseStatus
    format: AdvertiseFormat
    weeks: int
    publish: bool
    created: datetime
    updated: datetime
    category_ulids: list[str]
    regions: list[Region]
    price: Money
    period: date | None

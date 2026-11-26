from dataclasses import dataclass
from datetime import date
from myus.domain.payment.data import Money
from myus.utils.enum.advertise import AdvertiseType
from myus.utils.enum.i18n import Region


@dataclass(frozen=True, slots=True)
class AdvertiseCreateDTO:
    title: str
    url: str
    content: str
    is_published: bool
    type: AdvertiseType
    weeks: int
    regions: list[Region]
    ends_on: date | None


@dataclass(frozen=True, slots=True)
class AdvertiseUpdateDTO:
    title: str
    url: str
    content: str
    regions: list[Region]
    is_published: bool
    ends_on: date | None


@dataclass(frozen=True, slots=True)
class AdvertisePriceDTO:
    rate: int
    weekly: Money
    price: Money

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
    publish: bool
    type: AdvertiseType
    weeks: int
    category_ulids: list[str]
    regions: list[Region]
    period: date | None


@dataclass(frozen=True, slots=True)
class AdvertiseUpdateDTO:
    title: str
    url: str
    content: str
    publish: bool
    category_ulids: list[str]
    regions: list[Region]
    period: date | None


@dataclass(frozen=True, slots=True)
class AdvertisePriceDTO:
    rate: int
    weekly: Money
    price: Money

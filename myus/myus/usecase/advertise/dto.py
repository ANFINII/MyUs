from dataclasses import dataclass
from datetime import date
from myus.domain.payment.data import MoneyData
from myus.utils.enum.advertise import AdType
from myus.utils.enum.i18n import Region


@dataclass(frozen=True, slots=True)
class AdvertiseCreateDTO:
    title: str
    url: str
    content: str
    type: AdType
    weeks: int
    is_published: bool
    ends_on: date | None
    regions: list[Region]


@dataclass(frozen=True, slots=True)
class AdvertiseUpdateDTO:
    title: str
    url: str
    content: str
    is_published: bool
    ends_on: date | None
    regions: list[Region]


@dataclass(frozen=True, slots=True)
class AdvertisePriceDTO:
    rate: int
    weekly: MoneyData
    price: MoneyData

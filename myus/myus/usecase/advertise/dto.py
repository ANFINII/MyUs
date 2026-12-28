from dataclasses import dataclass
from datetime import date
from myus.domain.payment.data import MoneyData
from myus.utils.enum.advertise import AdLogSource, AdType, AdGender
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType
from myus.utils.enum.user import AgeGroup


@dataclass(frozen=True, slots=True)
class AdvertiseCreateDTO:
    title: str
    url: str
    content: str
    type: AdType
    gender: AdGender
    weeks: int
    is_published: bool
    ends_on: date | None
    regions: list[Region]
    ages: list[AgeGroup]


@dataclass(frozen=True, slots=True)
class AdvertiseUpdateDTO:
    title: str
    url: str
    content: str
    gender: AdGender
    is_published: bool
    ends_on: date | None
    regions: list[Region]
    ages: list[AgeGroup]


@dataclass(frozen=True, slots=True)
class AdvertisePriceDTO:
    rate: int
    weekly: MoneyData
    price: MoneyData


@dataclass(frozen=True, slots=True)
class AdvertiseReportSourceDTO:
    source: AdLogSource
    count: int


@dataclass(frozen=True, slots=True)
class AdvertiseReportMediaDTO:
    media_type: MediaType
    count: int


@dataclass(frozen=True, slots=True)
class AdvertiseReportDTO:
    play_count: int
    charged_play_count: int
    click_count: int
    charged_click_count: int
    counted_from: date
    play_counts: list[int]
    click_counts: list[int]
    sources: list[AdvertiseReportSourceDTO]
    medias: list[AdvertiseReportMediaDTO]

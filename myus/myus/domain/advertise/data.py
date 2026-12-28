from dataclasses import dataclass
from datetime import date, datetime
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat, AdGender
from myus.utils.enum.i18n import Region
from myus.utils.enum.user import AgeGroup
from ..payment.data import MoneyData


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
    type: AdType
    format: AdFormat
    gender: AdGender
    status: AdStatus
    price: MoneyData
    weeks: int
    play_amount: int
    click_amount: int
    impression: int
    view_count: int
    is_published: bool
    ends_on: date | None
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime
    regions: list[Region]
    ages: list[AgeGroup]

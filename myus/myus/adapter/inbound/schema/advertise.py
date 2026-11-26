from datetime import date, datetime
from pydantic import BaseModel
from myus.utils.enum.advertise import AdvertiseType, AdvertiseStatus, AdvertiseFormat
from myus.utils.enum.i18n import Region
from .common import FormDate, Title, Url
from .payment import MoneyOut
from .user import AuthorOut


class AdvertiseIn(BaseModel):
    title: Title
    url: Url
    content: str
    is_published: bool
    type: AdvertiseType
    weeks: int
    regions: list[Region] = []
    ends_on: FormDate


class AdvertiseUpdateIn(BaseModel):
    title: Title
    url: Url
    content: str
    regions: list[Region] = []
    is_published: bool
    ends_on: FormDate


class AdvertiseOut(BaseModel):
    ulid: str
    title: str
    url: str
    content: str
    image: str
    video: str
    view_count: int
    impression: int
    weeks: int
    price: MoneyOut
    type: AdvertiseType
    status: AdvertiseStatus
    format: AdvertiseFormat
    is_published: bool
    ends_on: date | None
    created_at: datetime
    updated_at: datetime
    regions: list[Region]
    author: AuthorOut | None


class AdvertiseListOut(BaseModel):
    total: int
    is_advertise: bool
    items: list[AdvertiseOut]


class AdvertiseReadOut(BaseModel):
    view_count: int


class AdvertisePriceOut(BaseModel):
    rate: int
    weekly: MoneyOut
    price: MoneyOut

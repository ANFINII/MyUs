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
    publish: bool
    type: AdvertiseType
    weeks: int
    category_ulids: list[str] = []
    regions: list[Region] = []
    period: FormDate


class AdvertiseUpdateIn(BaseModel):
    title: Title
    url: Url
    content: str
    publish: bool
    category_ulids: list[str] = []
    regions: list[Region] = []
    period: FormDate


class AdvertiseOut(BaseModel):
    ulid: str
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
    price: MoneyOut
    period: date | None
    author: AuthorOut | None


class AdvertiseListOut(BaseModel):
    total: int
    is_advertise: bool
    items: list[AdvertiseOut]


class AdvertiseReadOut(BaseModel):
    read: int


class AdvertisePriceOut(BaseModel):
    rate: int
    weekly: MoneyOut
    price: MoneyOut

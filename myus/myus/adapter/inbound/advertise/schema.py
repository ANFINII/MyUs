from datetime import date, datetime
from pydantic import BaseModel
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat, AdLogType, AdLogSource, AdGender
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType
from myus.utils.enum.user import AgeGroup
from ..common.schema import SearchIn, FormDate, Title, Url
from ..payment.schema import MoneyOut
from ..user.schema import AuthorOut


class AdvertiseCreateIn(BaseModel):
    title: Title
    url: Url
    content: str
    type: AdType
    gender: AdGender
    weeks: int
    is_published: bool
    ends_on: FormDate
    regions: list[Region] = []
    ages: list[AgeGroup] = []


class AdvertiseUpdateIn(BaseModel):
    title: Title
    url: Url
    content: str
    gender: AdGender
    is_published: bool
    ends_on: FormDate
    regions: list[Region] = []
    ages: list[AgeGroup] = []


class AdvertiseCreateOut(BaseModel):
    ulid: str


class AdvertiseOut(BaseModel):
    ulid: str
    title: str
    url: str
    content: str
    image: str
    video: str
    type: AdType
    format: AdFormat
    gender: AdGender
    status: AdStatus
    price: MoneyOut
    weeks: int
    play_amount: int
    click_amount: int
    impression: int
    view_count: int
    is_published: bool
    ends_on: date | None
    created_at: datetime
    updated_at: datetime
    regions: list[Region]
    ages: list[AgeGroup]
    author: AuthorOut | None


class AdvertiseSearchIn(SearchIn):
    type: AdType | None = None


class AdvertiseListOut(BaseModel):
    total: int
    is_advertise: bool
    items: list[AdvertiseOut]


class AdvertiseViewOut(BaseModel):
    view_count: int


class AdvertiseLogIn(BaseModel):
    media_type: MediaType
    media_ulid: str
    type: AdLogType
    source: AdLogSource


class AdvertiseReportSourceOut(BaseModel):
    source: AdLogSource
    count: int


class AdvertiseReportMediaOut(BaseModel):
    media_type: MediaType
    count: int


class AdvertiseReportOut(BaseModel):
    play_count: int
    charged_play_count: int
    click_count: int
    charged_click_count: int
    counted_from: date
    play_counts: list[int]
    click_counts: list[int]
    sources: list[AdvertiseReportSourceOut]
    medias: list[AdvertiseReportMediaOut]


class AdvertisePriceIn(BaseModel):
    weeks: int
    format: AdFormat
    regions: list[Region]


class AdvertisePriceOut(BaseModel):
    rate: int
    weekly: MoneyOut
    price: MoneyOut

from datetime import date, datetime
from pydantic import BaseModel
from myus.utils.enum.advertise import AdvertiseType
from .common import Title, Url
from .user import AuthorOut


class AdvertiseIn(BaseModel):
    title: Title
    url: Url
    content: str
    publish: bool
    period: date


class AdvertiseUpdateIn(BaseModel):
    title: Title
    url: Url
    content: str
    publish: bool
    period: date


class AdvertiseOut(BaseModel):
    ulid: str
    title: str
    url: str
    content: str
    image: str
    video: str
    read: int
    type: AdvertiseType
    period: date | None
    publish: bool
    created: datetime
    updated: datetime
    author: AuthorOut | None


class AdvertiseListOut(BaseModel):
    total: int
    is_advertise: bool
    items: list[AdvertiseOut]


class AdvertiseReadOut(BaseModel):
    read: int

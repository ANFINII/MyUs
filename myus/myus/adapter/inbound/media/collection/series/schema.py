from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import MediaType
from ....channel.schema import ChannelOut
from ....common.schema import Title


class SeriesCreateIn(BaseModel):
    channel_ulid: str
    media_type: MediaType
    title: Title


class SeriesUpdateIn(BaseModel):
    title: Title
    media_ulids: list[str]


class SeriesOut(BaseModel):
    ulid: str
    media_type: MediaType
    title: str
    count: int
    thumbnail: str
    updated_at: datetime


class SeriesListOut(BaseModel):
    items: list[SeriesOut]


class SeriesItemOut(BaseModel):
    ulid: str
    title: str
    thumbnail: str
    view_count: int
    is_published: bool
    published_at: datetime


class SeriesDetailOut(BaseModel):
    ulid: str
    media_type: MediaType
    title: str
    channel: ChannelOut
    items: list[SeriesItemOut]
    candidates: list[SeriesItemOut]


class SeriesCreateOut(BaseModel):
    ulid: str

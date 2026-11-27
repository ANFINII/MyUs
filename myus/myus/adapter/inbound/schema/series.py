from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import MediaType
from .channel import ChannelOut
from .common import Title


class SeriesIn(BaseModel):
    channel_ulid: str
    media_type: MediaType
    title: Title


class SeriesUpdateIn(BaseModel):
    title: Title
    media_ulids: list[str]


class SeriesOut(BaseModel):
    ulid: str
    title: str
    media_type: MediaType
    count: int
    media_ulid: str
    image: str
    updated_at: datetime


class SeriesListOut(BaseModel):
    items: list[SeriesOut]


class SeriesItemOut(BaseModel):
    ulid: str
    title: str
    image: str
    view_count: int
    is_published: bool
    published_at: datetime


class SeriesDetailOut(BaseModel):
    ulid: str
    title: str
    media_type: MediaType
    channel: ChannelOut
    items: list[SeriesItemOut]
    candidates: list[SeriesItemOut]


class SeriesCreateOut(BaseModel):
    ulid: str

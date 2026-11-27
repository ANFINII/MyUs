from dataclasses import dataclass
from datetime import datetime
from myus.domain.channel.data import ChannelData
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class SeriesDTO:
    ulid: str
    title: str
    media_type: MediaType
    count: int
    media_ulid: str
    image: str
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class SeriesItemDTO:
    ulid: str
    title: str
    image: str
    view_count: int
    is_published: bool
    published_at: datetime


@dataclass(frozen=True, slots=True)
class SeriesDetailDTO:
    ulid: str
    title: str
    media_type: MediaType
    channel: ChannelData
    items: list[SeriesItemDTO]
    candidates: list[SeriesItemDTO]


@dataclass(frozen=True, slots=True)
class SeriesCreateDTO:
    channel_ulid: str
    media_type: MediaType
    title: str


@dataclass(frozen=True, slots=True)
class SeriesUpdateDTO:
    title: str
    media_ulids: list[str]


@dataclass(frozen=True, slots=True)
class MediaSeriesDTO:
    ulid: str
    title: str
    media_ids: list[int]

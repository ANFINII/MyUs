from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class QuipData:
    id: int
    ulid: str
    author_id: int
    channel_id: int | None
    parent_id: int | None
    text: str
    like_count: int
    repost_count: int
    reply_count: int
    edited_at: datetime | None
    pinned_at: datetime | None
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime
    images: list[QuipImageData]
    notes: list[QuipNoteData]
    hashtags: list[str]


@dataclass(frozen=True, slots=True)
class QuipImageData:
    id: int
    image: str
    format: str
    width: int
    height: int


@dataclass(frozen=True, slots=True)
class QuipNoteData:
    id: int
    ulid: str
    text: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class QuipHashtagTrendData:
    name: str
    count: int

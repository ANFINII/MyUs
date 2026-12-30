from dataclasses import dataclass
from datetime import datetime
from ..user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class QuipDTO:
    ulid: str
    parent_ulid: str | None
    text: str
    like_count: int
    repost_count: int
    reply_count: int
    is_like: bool
    is_repost: bool
    is_bookmark: bool
    reposted_at: datetime | None
    edited_at: datetime | None
    pinned_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO
    images: list[QuipImageDTO]
    notes: list[QuipNoteDTO]
    channel: QuipChannelDTO | None
    reposter: AuthorDTO | None


@dataclass(frozen=True, slots=True)
class QuipImageDTO:
    thumbnail: str
    image: str
    width: int
    height: int


@dataclass(frozen=True, slots=True)
class QuipNoteDTO:
    ulid: str
    text: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class QuipChannelDTO:
    ulid: str
    avatar: str
    name: str


@dataclass(frozen=True, slots=True)
class QuipCreateDTO:
    channel_ulid: str
    parent_ulid: str
    text: str


@dataclass(frozen=True, slots=True)
class QuipRepostDTO:
    repost_count: int
    is_repost: bool


@dataclass(frozen=True, slots=True)
class QuipPinDTO:
    is_pinned: bool


@dataclass(frozen=True, slots=True)
class QuipBookmarkDTO:
    is_bookmark: bool

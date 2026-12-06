from dataclasses import dataclass
from datetime import datetime
from ..user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class QuipChannelDTO:
    ulid: str
    avatar: str
    name: str


@dataclass(frozen=True, slots=True)
class QuipDTO:
    ulid: str
    text: str
    like_count: int
    is_like: bool
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO
    channel: QuipChannelDTO | None


@dataclass(frozen=True, slots=True)
class QuipCreateDTO:
    channel_ulid: str
    parent_ulid: str
    text: str

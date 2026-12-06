from dataclasses import dataclass
from datetime import datetime
from ..user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class QuipDTO:
    ulid: str
    text: str
    like_count: int
    is_like: bool
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO


@dataclass(frozen=True, slots=True)
class QuipCreateDTO:
    parent_ulid: str
    text: str

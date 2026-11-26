from dataclasses import dataclass
from datetime import datetime
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class MessageDTO:
    ulid: str
    text: str
    reply_count: int
    created: datetime
    updated: datetime
    author: AuthorDTO

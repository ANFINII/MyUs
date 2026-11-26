from dataclasses import dataclass
from datetime import datetime
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class MessageDTO:
    ulid: str
    reply_count: int
    text: str
    author: AuthorDTO
    created_at: datetime
    updated_at: datetime

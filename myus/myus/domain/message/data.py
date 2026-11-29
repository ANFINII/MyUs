from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class MessageData:
    id: int
    ulid: str
    author_id: int
    parent_id: int | None
    chat_id: int
    reply_count: int
    text: str
    is_ai: bool
    created_at: datetime
    updated_at: datetime

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class MessagePollOptionData:
    id: int
    ulid: str
    text: str
    sequence: int


@dataclass(frozen=True, slots=True)
class MessagePollData:
    id: int
    vote_limit: int
    is_closed: bool
    ends_at: datetime | None
    created_at: datetime
    options: list[MessagePollOptionData]


@dataclass(frozen=True, slots=True)
class MessageData:
    id: int
    ulid: str
    author_id: int
    chat_id: int
    parent_id: int | None
    text: str
    reply_count: int
    created_at: datetime
    updated_at: datetime
    poll: MessagePollData | None

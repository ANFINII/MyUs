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
    message_id: int
    is_multiple: bool
    is_closed: bool
    created_at: datetime
    options: list[MessagePollOptionData]

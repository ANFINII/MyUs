from dataclasses import dataclass
from datetime import date, datetime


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
    vote_limit: int
    is_closed: bool
    ends_on: date | None
    created_at: datetime
    options: list[MessagePollOptionData]

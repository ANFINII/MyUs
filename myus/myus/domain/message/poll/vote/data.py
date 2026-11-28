from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class MessagePollVoteData:
    id: int
    option_id: int
    user_id: int
    created_at: datetime

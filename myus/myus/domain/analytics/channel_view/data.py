from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True, slots=True)
class ChannelViewData:
    id: int
    user_id: int
    channel_id: int
    viewed_on: date

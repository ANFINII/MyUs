from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True, slots=True)
class ChannelViewerData:
    id: int
    user_id: int
    channel_id: int
    last_viewed_on: date

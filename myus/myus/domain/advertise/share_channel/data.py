from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class AdvertiseShareChannelData:
    id: int
    channel_id: int
    started_at: datetime | None
    created_at: datetime

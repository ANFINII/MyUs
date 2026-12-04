from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class WatchHistoryData:
    id: int
    user_id: int
    media_type: MediaType
    object_id: int
    seconds: int
    watched_at: datetime

from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True, slots=True)
class LiveUsageData:
    id: int
    user_id: int
    month_on: date
    broadcast_seconds: int
    viewer_seconds: int

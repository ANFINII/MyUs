from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.advertise import AdLogSource, AdLogType


@dataclass(frozen=True, slots=True)
class AdvertiseLogData:
    id: int
    advertise_id: int | None
    analytics_id: int
    user_id: int | None
    type: AdLogType
    source: AdLogSource
    ip_address: str
    created_at: datetime

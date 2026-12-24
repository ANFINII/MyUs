from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.advertise import AdLogSource, AdLogType


@dataclass(frozen=True, slots=True)
class AdvertiseLogData:
    id: int
    advertise_id: int
    analytics_id: int
    user_id: int | None
    type: AdLogType
    source: AdLogSource
    ip_address: str
    amount: int
    created_at: datetime

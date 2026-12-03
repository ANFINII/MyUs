from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class PriceNoticeData:
    id: int
    subscription_id: int
    price_id: int
    notified_at: datetime

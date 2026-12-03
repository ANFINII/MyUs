from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.payment import SubscriptionStatus


@dataclass(frozen=True, slots=True)
class SubscriptionData:
    id: int
    payment_customer_id: int
    external_id: str
    price_id: int
    status: SubscriptionStatus
    started_at: datetime
    period_ends_at: datetime
    canceled_at: datetime
    last_event_at: datetime

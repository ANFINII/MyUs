from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.payment import SubscriptionStatus
from ..data import MoneyData


@dataclass(frozen=True, slots=True)
class SubscriptionData:
    id: int
    payment_customer_id: int
    seller_id: str
    external_id: str
    product_code: str
    price_id: int
    status: SubscriptionStatus
    price: MoneyData
    started_at: datetime
    period_ends_at: datetime
    canceled_at: datetime
    last_event_at: datetime

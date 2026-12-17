from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class PurchaseData:
    id: int
    user_id: int
    product_id: int
    price_id: int
    transaction_id: int
    expires_at: datetime | None
    created_at: datetime

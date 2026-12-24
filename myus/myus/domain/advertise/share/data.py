from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class AdvertiseShareData:
    id: int
    user_id: int
    external_id: str
    month: str
    amount: int
    transfer_amount: int
    transferred_at: datetime | None

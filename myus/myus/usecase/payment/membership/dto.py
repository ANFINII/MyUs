from dataclasses import dataclass
from datetime import datetime
from myus.domain.payment.data import MoneyData


@dataclass(frozen=True, slots=True)
class PaymentMembershipDTO:
    price: MoneyData | None
    description: str
    perks: list[str]
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None

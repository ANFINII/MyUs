from dataclasses import dataclass
from datetime import datetime
from myus.domain.payment.data import Money


@dataclass(frozen=True, slots=True)
class PaymentMembershipDTO:
    price: Money | None
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None

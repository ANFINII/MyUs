from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PayoutStatus


@dataclass(frozen=True, slots=True)
class PayoutData:
    id: int
    provider: PaymentProvider
    external_id: str
    status: PayoutStatus
    currency: Currency
    amount: int
    arrives_at: datetime
    last_event_at: datetime

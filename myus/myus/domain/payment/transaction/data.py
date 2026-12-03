from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentStatus


@dataclass(frozen=True, slots=True)
class TransactionData:
    id: int
    payment_customer_id: int
    subscription_id: int
    price_id: int
    seller_id: int
    external_id: str
    receipt_number: str
    status: PaymentStatus
    currency: Currency
    tax_rate: int
    paid_at: datetime
    last_event_at: datetime

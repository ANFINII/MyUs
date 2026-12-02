from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PayoutStatus


@dataclass(frozen=True, slots=True)
class PayoutDetail:
    external_id: str
    provider: PaymentProvider
    currency: Currency
    amount: int
    arrives_at: datetime
    balance_external_ids: list[str]


@dataclass(frozen=True, slots=True)
class OpenPayout:
    status: PayoutStatus
    seq: int
    last_occurred_at: datetime
    detail: PayoutDetail


@dataclass(frozen=True, slots=True)
class ClosedPayout:
    status: PayoutStatus
    seq: int
    last_occurred_at: datetime
    detail: PayoutDetail


type PayoutState = OpenPayout | ClosedPayout

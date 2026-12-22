from dataclasses import dataclass
from datetime import datetime
from typing import assert_never
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PaymentStatus


@dataclass(frozen=True, slots=True)
class TransactionDetail:
    external_id: str
    customer_id: str
    user_ulid: str
    subscription_external_id: str
    provider: PaymentProvider
    product_code: str
    receipt_number: str
    currency: Currency
    paid_at: datetime
    price_ulid: str = ""
    expires_at: datetime | None = None


@dataclass(frozen=True, slots=True)
class CapturedTransaction:
    seq: int
    last_occurred_at: datetime
    detail: TransactionDetail


@dataclass(frozen=True, slots=True)
class RefundedTransaction:
    seq: int
    last_occurred_at: datetime
    detail: TransactionDetail


type TransactionState = CapturedTransaction | RefundedTransaction


def convert_status(state: TransactionState) -> PaymentStatus:
    match state:
        case CapturedTransaction():
            return PaymentStatus.CAPTURED
        case RefundedTransaction():
            return PaymentStatus.REFUNDED
        case _:
            assert_never(state)

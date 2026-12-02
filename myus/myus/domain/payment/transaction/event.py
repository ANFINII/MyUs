from dataclasses import dataclass
from myus.utils.enum.payment import PaymentProvider
from .state import TransactionDetail


TRANSACTION_AGGREGATE_TYPE = "Transaction"


@dataclass(frozen=True, slots=True)
class TransactionCaptured:
    detail: TransactionDetail


@dataclass(frozen=True, slots=True)
class TransactionRefunded:
    pass


type TransactionEvent = TransactionCaptured | TransactionRefunded


TRANSACTION_EVENT_CLASSES = {
    "Transaction.Captured.V1": TransactionCaptured,
    "Transaction.Refunded.V1": TransactionRefunded,
}


def transaction_aggregate_id(provider: PaymentProvider, external_id: str) -> str:
    return f"{provider.value}:{external_id}"

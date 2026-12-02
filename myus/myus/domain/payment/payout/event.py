from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.payment import PaymentProvider, PayoutStatus
from .state import PayoutDetail


PAYOUT_AGGREGATE_TYPE = "Payout"


@dataclass(frozen=True, slots=True)
class PayoutOpened:
    status: PayoutStatus
    detail: PayoutDetail


@dataclass(frozen=True, slots=True)
class PayoutUpdated:
    status: PayoutStatus
    arrives_at: datetime
    balance_external_ids: list[str]


type PayoutEvent = PayoutOpened | PayoutUpdated


PAYOUT_EVENT_CLASSES = {
    "Payout.Opened.V1": PayoutOpened,
    "Payout.Updated.V1": PayoutUpdated,
}


def payout_aggregate_id(provider: PaymentProvider, external_id: str) -> str:
    return f"{provider.value}:{external_id}"

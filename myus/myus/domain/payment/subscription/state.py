from dataclasses import dataclass
from datetime import datetime
from typing import assert_never
from myus.utils.enum.payment import PaymentProvider, SubscriptionStatus
from ..data import MoneyData


@dataclass(frozen=True, slots=True)
class SubscriptionDetail:
    external_id: str
    customer_id: str
    user_ulid: str
    provider: PaymentProvider
    product_code: str
    price: MoneyData
    started_at: datetime
    period_ends_at: datetime
    canceled_at: datetime
    price_ulid: str = ""


@dataclass(frozen=True, slots=True)
class IncompleteSubscription:
    seq: int
    last_occurred_at: datetime
    detail: SubscriptionDetail


@dataclass(frozen=True, slots=True)
class ActiveSubscription:
    cancellation_request_id: str
    seq: int
    last_occurred_at: datetime
    detail: SubscriptionDetail


@dataclass(frozen=True, slots=True)
class PastDueSubscription:
    cancellation_request_id: str
    seq: int
    last_occurred_at: datetime
    detail: SubscriptionDetail


@dataclass(frozen=True, slots=True)
class EndedSubscription:
    status: SubscriptionStatus
    seq: int
    last_occurred_at: datetime
    detail: SubscriptionDetail


type SubscriptionState = IncompleteSubscription | ActiveSubscription | PastDueSubscription | EndedSubscription


def convert_status(state: SubscriptionState) -> SubscriptionStatus:
    match state:
        case IncompleteSubscription():
            return SubscriptionStatus.INCOMPLETE
        case ActiveSubscription():
            return SubscriptionStatus.ACTIVE
        case PastDueSubscription():
            return SubscriptionStatus.PAST_DUE
        case EndedSubscription(status=status):
            return status
        case _:
            assert_never(state)

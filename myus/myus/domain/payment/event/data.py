from dataclasses import dataclass, field
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PayoutStatus, SubscriptionStatus, WebhookEventType
from ..data import MoneyData


@dataclass(frozen=True, slots=True)
class PaymentEventData:
    id: int
    event_type: WebhookEventType
    event_id: str
    external_id: str
    provider: PaymentProvider
    payload: str
    last_error: str
    attempts: int
    occurred_at: datetime
    processed_at: datetime
    content: PaymentEventContent


@dataclass(frozen=True, slots=True)
class ProviderSubscriptionData:
    external_id: str
    customer_id: str
    user_ulid: str
    provider: PaymentProvider
    product_code: str
    status: SubscriptionStatus
    price: MoneyData
    started_at: datetime
    period_ends_at: datetime
    canceled_at: datetime
    price_external_id: str = ""


@dataclass(frozen=True, slots=True)
class BalanceData:
    external_id: str
    amount: int
    fee: int
    currency: Currency
    occurred_at: datetime


@dataclass(frozen=True, slots=True)
class PaymentPaidContentData:
    customer_id: str
    user_ulid: str
    subscription_external_id: str
    receipt_number: str
    balance: BalanceData
    transfer_balances: list[BalanceData] = field(default_factory=list)


@dataclass(frozen=True, slots=True)
class PaymentFailedContentData:
    user_ulid: str = ""
    subscription_external_id: str = ""
    attempt_count: int = 0


@dataclass(frozen=True, slots=True)
class PurchasePaidContentData:
    customer_id: str
    user_ulid: str
    product_code: str
    receipt_number: str
    balance: BalanceData
    transfer_balance: BalanceData
    price_ulid: str = ""


@dataclass(frozen=True, slots=True)
class AdvertisePaidContentData:
    customer_id: str
    user_ulid: str
    advertise_ulid: str
    receipt_number: str
    balance: BalanceData


@dataclass(frozen=True, slots=True)
class AdSharePaidContentData:
    user_ulid: str
    month: str
    balance: BalanceData


@dataclass(frozen=True, slots=True)
class RefundContentData:
    balances: list[BalanceData]
    transfer_balances: list[BalanceData] = field(default_factory=list)


@dataclass(frozen=True, slots=True)
class PayoutContentData:
    amount: int
    currency: Currency
    status: PayoutStatus
    arrives_at: datetime
    balance_external_ids: list[str]


type PaymentEventContent = ProviderSubscriptionData | PaymentPaidContentData | PaymentFailedContentData | RefundContentData | PayoutContentData | PurchasePaidContentData | AdvertisePaidContentData | AdSharePaidContentData

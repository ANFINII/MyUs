from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Country, Currency, Locale
from myus.utils.enum.payment import CancelError, CheckoutError, PriceCreateError, PaymentMethodSessionError, PaymentProvider, PaymentType, PriceInterval, PlanChangeError, RevokeError, SellerOnboardError, SellerStatusError, TransferError, WebhookVerifyError
from ..data import MoneyData
from ..event.data import BalanceData, PaymentEventData, ProviderSubscriptionData


@dataclass(frozen=True, slots=True)
class PriceCreateData:
    product_ulid: str
    price_ulid: str
    name: str
    interval: PriceInterval
    currency: Currency
    amount: int


@dataclass(frozen=True, slots=True)
class PriceCreatedData:
    external_id: str


@dataclass(frozen=True, slots=True)
class PriceCreateFailedData:
    error: PriceCreateError
    message: str


type PriceCreateResult = PriceCreatedData | PriceCreateFailedData


@dataclass(frozen=True, slots=True)
class CheckoutData:
    group: str
    product_code: str
    price_ulid: str
    price_external_id: str
    description: str
    price: MoneyData
    payment_type: PaymentType
    locale: Locale
    customer: CustomerData
    redirect: RedirectUrlsData
    marketplace: MarketplaceData


@dataclass(frozen=True, slots=True)
class CustomerData:
    user_ulid: str
    email: str


@dataclass(frozen=True, slots=True)
class RedirectUrlsData:
    success_url: str
    cancel_url: str


@dataclass(frozen=True, slots=True)
class MarketplaceData:
    seller_id: str
    fee_rate: int


@dataclass(frozen=True, slots=True)
class CheckoutCreatedData:
    session: CheckoutSessionData


@dataclass(frozen=True, slots=True)
class CheckoutSessionData:
    external_id: str
    provider: PaymentProvider
    redirect_url: str


@dataclass(frozen=True, slots=True)
class CheckoutFailedData:
    error: CheckoutError
    message: str


type CheckoutResult = CheckoutCreatedData | CheckoutFailedData


@dataclass(frozen=True, slots=True)
class WebhookVerifiedData:
    event: PaymentEventData


@dataclass(frozen=True, slots=True)
class WebhookVerifyFailedData:
    error: WebhookVerifyError
    message: str


type WebhookVerifyResult = WebhookVerifiedData | WebhookVerifyFailedData


@dataclass(frozen=True, slots=True)
class CancelSuccessData:
    canceled_at: datetime
    period_ends_at: datetime


@dataclass(frozen=True, slots=True)
class CancelFailedData:
    error: CancelError
    message: str


type CancelResult = CancelSuccessData | CancelFailedData


@dataclass(frozen=True, slots=True)
class RevokeSuccessData:
    subscription: ProviderSubscriptionData


@dataclass(frozen=True, slots=True)
class RevokeFailedData:
    error: RevokeError
    message: str


type RevokeResult = RevokeSuccessData | RevokeFailedData


@dataclass(frozen=True, slots=True)
class PlanChangeSuccessData:
    subscription: ProviderSubscriptionData


@dataclass(frozen=True, slots=True)
class PlanChangeFailedData:
    error: PlanChangeError
    message: str


type PlanChangeResult = PlanChangeSuccessData | PlanChangeFailedData


@dataclass(frozen=True, slots=True)
class PaymentMethodSessionCreatedData:
    redirect_url: str


@dataclass(frozen=True, slots=True)
class PaymentMethodSessionFailedData:
    error: PaymentMethodSessionError
    message: str


type PaymentMethodSessionResult = PaymentMethodSessionCreatedData | PaymentMethodSessionFailedData


@dataclass(frozen=True, slots=True)
class SellerOnboardData:
    external_id: str
    user_ulid: str
    email: str
    country: Country
    return_url: str
    refresh_url: str


@dataclass(frozen=True, slots=True)
class SellerOnboardCreatedData:
    external_id: str
    redirect_url: str


@dataclass(frozen=True, slots=True)
class SellerOnboardFailedData:
    error: SellerOnboardError
    message: str


type SellerOnboardResult = SellerOnboardCreatedData | SellerOnboardFailedData


@dataclass(frozen=True, slots=True)
class SellerStatusSuccessData:
    is_enabled: bool


@dataclass(frozen=True, slots=True)
class SellerStatusFailedData:
    error: SellerStatusError
    message: str


type SellerStatusResult = SellerStatusSuccessData | SellerStatusFailedData


@dataclass(frozen=True, slots=True)
class TransferData:
    seller_external_id: str
    amount: int
    currency: Currency
    group: str
    idempotency_key: str


@dataclass(frozen=True, slots=True)
class TransferSuccessData:
    external_id: str
    balance: BalanceData


@dataclass(frozen=True, slots=True)
class TransferFailedData:
    error: TransferError
    message: str


type TransferResult = TransferSuccessData | TransferFailedData

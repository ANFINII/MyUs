from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import LedgerEntryType, PaymentType


class PaymentCheckoutIn(BaseModel):
    plan: str
    locale: Locale


class PaymentProductCheckoutIn(BaseModel):
    product_ulid: str
    locale: Locale


class PaymentMembershipCheckoutIn(BaseModel):
    channel_ulid: str
    locale: Locale


class PaymentMembershipIn(BaseModel):
    channel_ulid: str
    price: int


class PaymentMembershipChannelIn(BaseModel):
    channel_ulid: str


class PaymentAdvertiseCheckoutIn(BaseModel):
    advertise_ulid: str
    locale: Locale


class PaymentAdvertiseCancelIn(BaseModel):
    advertise_ulid: str


class PaymentChangeIn(BaseModel):
    plan: str


class PaymentMethodIn(BaseModel):
    locale: Locale


class PaymentSellerOnboardIn(BaseModel):
    locale: Locale


class PaymentCheckoutOut(BaseModel):
    url: str


class PaymentMethodOut(BaseModel):
    url: str


class PaymentSellerOnboardOut(BaseModel):
    url: str


class PaymentSellerOut(BaseModel):
    is_available: bool
    is_registered: bool
    is_enabled: bool
    currency: Currency


class PaymentSaleOut(BaseModel):
    entry_type: LedgerEntryType
    payment_type: PaymentType
    currency: Currency
    amount: int
    fee: int
    earning: int
    occurred_at: datetime


class PaymentWebhookOut(BaseModel):
    message: str


class PaymentCancelOut(BaseModel):
    canceled_at: datetime
    period_ends_at: datetime


class PaymentSubscriptionOut(BaseModel):
    is_canceled: bool
    is_past_due: bool
    period_ends_at: datetime


class MoneyOut(BaseModel):
    amount: int
    currency: Currency


class PaymentAdvertiseCancelOut(BaseModel):
    refund: MoneyOut


class ProductOut(BaseModel):
    ulid: str
    price: MoneyOut


class PaymentPlanOut(BaseModel):
    name: str
    price: MoneyOut


class PaymentMembershipOut(BaseModel):
    price: MoneyOut | None
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None

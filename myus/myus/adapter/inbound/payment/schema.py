from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.advertise import AdShareStatus
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.media import MediaType
from myus.utils.enum.payment import LedgerEntryType, PaymentType, ProductStatus
from ..channel.schema import ChannelOut


class MoneyOut(BaseModel):
    amount: int
    currency: Currency


class ProductOut(BaseModel):
    ulid: str
    status: ProductStatus
    price: MoneyOut


class PaymentSubscriptionCheckoutIn(BaseModel):
    plan: str
    locale: Locale


class PaymentSubscriptionIn(BaseModel):
    plan: str


class PaymentMethodIn(BaseModel):
    locale: Locale


class PaymentSubscriptionOut(BaseModel):
    is_canceled: bool
    is_past_due: bool
    period_ends_at: datetime


class PaymentPlanOut(BaseModel):
    name: str
    price: MoneyOut


class PaymentCheckoutOut(BaseModel):
    url: str


class PaymentCancelOut(BaseModel):
    canceled_at: datetime
    period_ends_at: datetime


class PaymentMethodOut(BaseModel):
    url: str


class PaymentProductCheckoutIn(BaseModel):
    product_ulid: str
    locale: Locale


class PaymentMembershipIn(BaseModel):
    channel_ulid: str
    price: int
    description: str


class PaymentMembershipChannelIn(BaseModel):
    channel_ulid: str


class PaymentMembershipCheckoutIn(BaseModel):
    channel_ulid: str
    locale: Locale


class PaymentMembershipOut(BaseModel):
    price: MoneyOut | None
    description: str
    member_count: int
    banner: str
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None


class PaymentMembershipJoinOut(BaseModel):
    channel: ChannelOut
    price: MoneyOut
    started_at: datetime
    period_ends_at: datetime
    is_canceled: bool


class PaymentMembershipMemberOut(BaseModel):
    started_at: datetime
    months: int
    is_canceled: bool


class PaymentAdvertiseCheckoutIn(BaseModel):
    advertise_ulid: str
    locale: Locale


class PaymentAdvertiseShareOut(BaseModel):
    month: str
    amount: int
    transfer_amount: int
    is_estimated: bool
    transferred_at: datetime | None


class PaymentAdvertiseShareWorkOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    play_count: int
    click_count: int
    amount: int
    channel: ChannelOut


class PaymentAdvertiseShareChannelIn(BaseModel):
    channel_ulid: str


class PaymentAdvertiseShareChannelOut(BaseModel):
    subscriber_count: int
    view_count: int
    can_enable: bool
    status: AdShareStatus
    started_at: datetime | None


class PaymentSellerOnboardIn(BaseModel):
    locale: Locale


class PaymentSellerOut(BaseModel):
    currency: Currency
    is_available: bool
    can_register: bool
    is_registered: bool
    is_enabled: bool


class PaymentSaleOut(BaseModel):
    entry_type: LedgerEntryType
    payment_type: PaymentType
    currency: Currency
    amount: int
    fee: int
    earning: int
    occurred_at: datetime


class PaymentPurchaseOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    currency: Currency
    amount: int
    expires_at: datetime | None
    created_at: datetime
    channel: ChannelOut


class PaymentSellerPurchaseOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    currency: Currency
    amount: int
    fee: int
    earning: int
    created_at: datetime
    channel: ChannelOut


class PaymentSellerOnboardOut(BaseModel):
    url: str


class PaymentWebhookOut(BaseModel):
    message: str

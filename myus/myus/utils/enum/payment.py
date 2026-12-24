from enum import Enum


class PaymentProvider(str, Enum):
    STRIPE = "Stripe"


class PaymentType(str, Enum):
    SUBSCRIPTION = "Subscription"
    ONE_TIME = "OneTime"


class ProductType(str, Enum):
    PLAN = "Plan"
    BLOG = "Blog"
    HIRES = "Hires"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"
    MEMBERSHIP = "Membership"


class ProductItemType(str, Enum):
    CHANNEL = "Channel"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"


class ProductStatus(str, Enum):
    ON_SALE = "OnSale"
    STOPPED = "Stopped"


class SaleStatus(str, Enum):
    FREE = "Free"
    ON_SALE = "OnSale"
    STOPPED = "Stopped"


class PriceType(str, Enum):
    ONE_TIME = "OneTime"
    RECURRING = "Recurring"


class PriceInterval(str, Enum):
    MONTH = "Month"
    YEAR = "Year"


class PriceCreateError(str, Enum):
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class CheckoutError(str, Enum):
    UNKNOWN_PRODUCT = "UnknownProduct"
    INVALID_AMOUNT = "InvalidAmount"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class CancelError(str, Enum):
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class RevokeError(str, Enum):
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class PlanChangeError(str, Enum):
    UNKNOWN_PRODUCT = "UnknownProduct"
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class PaymentMethodSessionError(str, Enum):
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class SellerOnboardError(str, Enum):
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class SellerStatusError(str, Enum):
    NOT_FOUND = "NotFound"
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class TransferError(str, Enum):
    PROVIDER_REJECTED = "ProviderRejected"
    NETWORK_ERROR = "NetworkError"


class SubscriptionStatus(str, Enum):
    ACTIVE = "Active"
    PAST_DUE = "PastDue"
    CANCELED = "Canceled"
    EXPIRED = "Expired"
    INCOMPLETE = "Incomplete"


class PaymentStatus(str, Enum):
    PENDING = "Pending"
    AUTHORIZED = "Authorized"
    CAPTURED = "Captured"
    FAILED = "Failed"
    REFUNDED = "Refunded"
    CANCELED = "Canceled"


class WebhookEventType(str, Enum):
    PAYMENT_SUCCEEDED = "PaymentSucceeded"
    PAYMENT_FAILED = "PaymentFailed"
    SUBSCRIPTION_CREATED = "SubscriptionCreated"
    SUBSCRIPTION_UPDATED = "SubscriptionUpdated"
    SUBSCRIPTION_CANCELED = "SubscriptionCanceled"
    REFUND_ISSUED = "RefundIssued"
    PAYOUT_PAID = "PayoutPaid"
    PURCHASE_SUCCEEDED = "PurchaseSucceeded"
    AD_SHARE_PAID = "AdSharePaid"


class WebhookVerifyError(str, Enum):
    INVALID_SIGNATURE = "InvalidSignature"
    MALFORMED_PAYLOAD = "MalformedPayload"
    UNSUPPORTED_EVENT = "UnsupportedEvent"


class LedgerEntryType(str, Enum):
    SALE = "Sale"
    REFUND = "Refund"
    FEE = "Fee"
    TRANSFER = "Transfer"
    TRANSFER_REVERSAL = "TransferReversal"
    AD_SHARE = "AdShare"


class PayoutStatus(str, Enum):
    PENDING = "Pending"
    IN_TRANSIT = "InTransit"
    PAID = "Paid"
    FAILED = "Failed"
    CANCELED = "Canceled"

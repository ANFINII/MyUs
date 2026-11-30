from dataclasses import dataclass
from datetime import datetime
from myus.domain.payment.data import Money
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import LedgerEntryType, PaymentType, PaymentProvider


@dataclass(frozen=True, slots=True)
class PaymentSellerDTO:
    is_available: bool
    is_registered: bool
    is_enabled: bool
    currency: Currency


@dataclass(frozen=True, slots=True)
class PaymentSaleDTO:
    entry_type: LedgerEntryType
    payment_type: PaymentType
    currency: Currency
    amount: int
    fee: int
    earning: int
    occurred_at: datetime


@dataclass(frozen=True, slots=True)
class PaymentMembershipDTO:
    price: Money | None
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None


@dataclass(frozen=True, slots=True)
class PaymentPlanDTO:
    name: str
    price: Money


@dataclass(frozen=True, slots=True)
class LedgerRowDTO:
    occurred_at: datetime
    provider: PaymentProvider
    entry_type: LedgerEntryType
    amount: int
    tax_amount: int
    currency: Currency
    transaction_external_id: str
    receipt_number: str
    payout_external_id: str
    payout_arrives_at: datetime | None

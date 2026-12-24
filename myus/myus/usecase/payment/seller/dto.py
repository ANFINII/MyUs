from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import LedgerEntryType, PaymentType


@dataclass(frozen=True, slots=True)
class PaymentSellerDTO:
    currency: Currency
    is_available: bool
    can_register: bool
    is_registered: bool
    is_enabled: bool


@dataclass(frozen=True, slots=True)
class PaymentSaleDTO:
    entry_type: LedgerEntryType
    payment_type: PaymentType
    currency: Currency
    amount: int
    fee: int
    earning: int
    occurred_at: datetime

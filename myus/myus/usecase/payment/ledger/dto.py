from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider


@dataclass(frozen=True, slots=True)
class LedgerRowDTO:
    transaction_external_id: str
    payout_external_id: str
    provider: PaymentProvider
    entry_type: LedgerEntryType
    amount: int
    tax_amount: int
    currency: Currency
    receipt_number: str
    occurred_at: datetime
    payout_arrives_at: datetime | None

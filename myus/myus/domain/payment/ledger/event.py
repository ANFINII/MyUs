from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider


LEDGER_AGGREGATE_TYPE = "Ledger"


@dataclass(frozen=True, slots=True)
class LedgerEntryRecorded:
    transaction_external_id: str
    event_id: str
    external_id: str
    entry_type: LedgerEntryType
    amount: int
    tax_amount: int
    occurred_at: datetime


@dataclass(frozen=True, slots=True)
class LedgerPayoutLinked:
    payout_external_id: str
    external_ids: list[str]


@dataclass(frozen=True, slots=True)
class LedgerClosed:
    pass


type LedgerEvent = LedgerEntryRecorded | LedgerPayoutLinked | LedgerClosed


LEDGER_EVENT_CLASSES = {
    "Ledger.EntryRecorded.V1": LedgerEntryRecorded,
    "Ledger.PayoutLinked.V1": LedgerPayoutLinked,
    "Ledger.Closed.V1": LedgerClosed,
}


def ledger_aggregate_id(provider: PaymentProvider, fiscal_year: int) -> str:
    return f"{provider.value}:{fiscal_year}"


def ledger_entry_key(external_id: str, entry_type: LedgerEntryType) -> str:
    return f"{external_id}:{entry_type.value}"

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class LedgerEntryIndexData:
    id: int
    ledger_id: str
    idempotency_key: str

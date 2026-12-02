from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class OpenLedger:
    seq: int
    keys: frozenset[str]
    payout_external_ids: dict[str, str]


@dataclass(frozen=True, slots=True)
class ClosedLedger:
    seq: int
    keys: frozenset[str]
    payout_external_ids: dict[str, str]


type LedgerState = OpenLedger | ClosedLedger

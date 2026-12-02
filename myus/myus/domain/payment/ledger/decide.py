from typing import assert_never
from myus.utils.common.result import Result, ValidateError, ValidationError
from .event import LedgerClosed, LedgerEntryRecorded, LedgerEvent, LedgerPayoutLinked, ledger_entry_key
from .state import ClosedLedger, LedgerState, OpenLedger


def record(state: LedgerState | None, entries: list[LedgerEntryRecorded]) -> Result[list[LedgerEvent], ValidateError]:
    match state:
        case None:
            keys: frozenset[str] = frozenset()
        case OpenLedger():
            keys = state.keys
        case ClosedLedger():
            return Result.err(ValidationError("Ledger already closed"))
        case _:
            assert_never(state)

    events: list[LedgerEvent] = []
    recorded = set(keys)
    for entry in entries:
        key = ledger_entry_key(entry.external_id, entry.entry_type)
        if key in recorded:
            continue
        recorded.add(key)
        events.append(entry)

    return Result.ok(events)


def link_payout(state: LedgerState | None, payout_external_id: str, external_ids: list[str]) -> Result[list[LedgerEvent], ValidateError]:
    if state is None:
        return Result.ok([])

    linked_ids = [i for i in external_ids if i in state.payout_external_ids and state.payout_external_ids[i] != payout_external_id]
    if len(linked_ids) == 0:
        return Result.ok([])

    return Result.ok([LedgerPayoutLinked(payout_external_id=payout_external_id, external_ids=linked_ids)])


def close(state: LedgerState | None) -> Result[list[LedgerEvent], ValidateError]:
    match state:
        case None | OpenLedger():
            return Result.ok([LedgerClosed()])
        case ClosedLedger():
            return Result.ok([])
        case _:
            assert_never(state)

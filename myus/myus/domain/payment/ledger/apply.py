from myus.utils.common.result import HistoryCorruptedError, Result
from .event import LedgerClosed, LedgerEntryRecorded, LedgerEvent, LedgerPayoutLinked, ledger_entry_key
from .state import ClosedLedger, LedgerState, OpenLedger
from ...es.data import EventEnvelopeData


def replay(history: list[EventEnvelopeData[LedgerEvent]]) -> Result[LedgerState | None, HistoryCorruptedError]:
    state: LedgerState | None = None
    for envelope in history:
        apply_ret = apply(state, envelope)
        if apply_ret.is_err:
            return Result.err(apply_ret.err_value)
        state = apply_ret.ok_value

    return Result.ok(state)


def apply(state: LedgerState | None, envelope: EventEnvelopeData[LedgerEvent]) -> Result[LedgerState, HistoryCorruptedError]:
    expected_seq = 1 if state is None else state.seq + 1
    if envelope.seq != expected_seq:
        return Result.err(HistoryCorruptedError(f"seq expected={expected_seq} actual={envelope.seq} aggregate_id={envelope.aggregate_id}"))

    seq = envelope.seq
    match state, envelope.event:
        case None, LedgerEntryRecorded(external_id=external_id, entry_type=entry_type):
            return Result.ok(OpenLedger(seq=seq, keys=frozenset([ledger_entry_key(external_id, entry_type)]), payout_external_ids={external_id: ""}))
        case OpenLedger(), LedgerEntryRecorded(external_id=external_id, entry_type=entry_type):
            payout_external_ids = {external_id: ""} | state.payout_external_ids
            return Result.ok(OpenLedger(seq=seq, keys=state.keys | {ledger_entry_key(external_id, entry_type)}, payout_external_ids=payout_external_ids))
        case OpenLedger(), LedgerPayoutLinked(payout_external_id=payout_external_id, external_ids=external_ids):
            return Result.ok(OpenLedger(seq=seq, keys=state.keys, payout_external_ids=state.payout_external_ids | dict.fromkeys(external_ids, payout_external_id)))
        case ClosedLedger(), LedgerPayoutLinked(payout_external_id=payout_external_id, external_ids=external_ids):
            return Result.ok(ClosedLedger(seq=seq, keys=state.keys, payout_external_ids=state.payout_external_ids | dict.fromkeys(external_ids, payout_external_id)))
        case None, LedgerClosed():
            return Result.ok(ClosedLedger(seq=seq, keys=frozenset(), payout_external_ids={}))
        case OpenLedger(), LedgerClosed():
            return Result.ok(ClosedLedger(seq=seq, keys=state.keys, payout_external_ids=state.payout_external_ids))
        case _:
            return Result.err(HistoryCorruptedError(f"event={type(envelope.event).__name__} not acceptable in state={type(state).__name__} aggregate_id={envelope.aggregate_id} seq={seq}"))

from myus.utils.common.result import HistoryCorruptedError, Result
from .event import TransactionCaptured, TransactionEvent, TransactionRefunded
from .state import CapturedTransaction, RefundedTransaction, TransactionState
from ...es.data import EventEnvelopeData


def replay(history: list[EventEnvelopeData[TransactionEvent]]) -> Result[TransactionState | None, HistoryCorruptedError]:
    state: TransactionState | None = None
    for envelope in history:
        apply_ret = apply(state, envelope)
        if apply_ret.is_err:
            return Result.err(apply_ret.err_value)
        state = apply_ret.ok_value

    return Result.ok(state)


def apply(state: TransactionState | None, envelope: EventEnvelopeData[TransactionEvent]) -> Result[TransactionState, HistoryCorruptedError]:
    expected_seq = 1 if state is None else state.seq + 1
    if envelope.seq != expected_seq:
        return Result.err(HistoryCorruptedError(f"seq expected={expected_seq} actual={envelope.seq} aggregate_id={envelope.aggregate_id}"))

    seq = envelope.seq
    occurred_at = envelope.occurred_at
    match state, envelope.event:
        case None, TransactionCaptured(detail=detail):
            return Result.ok(CapturedTransaction(seq=seq, last_occurred_at=occurred_at, detail=detail))
        case CapturedTransaction(), TransactionRefunded():
            return Result.ok(RefundedTransaction(seq=seq, last_occurred_at=occurred_at, detail=state.detail))
        case _:
            return Result.err(HistoryCorruptedError(f"event={type(envelope.event).__name__} not acceptable in state={type(state).__name__} aggregate_id={envelope.aggregate_id} seq={seq}"))

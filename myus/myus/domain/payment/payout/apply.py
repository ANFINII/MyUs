from dataclasses import replace
from datetime import datetime
from typing import assert_never
from myus.utils.common.result import HistoryCorruptedError, Result
from myus.utils.enum.payment import PayoutStatus
from .event import PayoutEvent, PayoutOpened, PayoutUpdated
from .state import ClosedPayout, OpenPayout, PayoutDetail, PayoutState
from ...es.data import EventEnvelopeData


def replay(history: list[EventEnvelopeData[PayoutEvent]]) -> Result[PayoutState | None, HistoryCorruptedError]:
    state: PayoutState | None = None
    for envelope in history:
        apply_ret = apply(state, envelope)
        if apply_ret.is_err:
            return Result.err(apply_ret.err_value)
        state = apply_ret.ok_value

    return Result.ok(state)


def apply(state: PayoutState | None, envelope: EventEnvelopeData[PayoutEvent]) -> Result[PayoutState, HistoryCorruptedError]:
    expected_seq = 1 if state is None else state.seq + 1
    if envelope.seq != expected_seq:
        return Result.err(HistoryCorruptedError(f"seq expected={expected_seq} actual={envelope.seq} aggregate_id={envelope.aggregate_id}"))

    seq = envelope.seq
    occurred_at = envelope.occurred_at
    match state, envelope.event:
        case None, PayoutOpened(status=status, detail=detail):
            return Result.ok(convert_state(status, seq, occurred_at, detail))
        case OpenPayout() | ClosedPayout(), PayoutUpdated(status=status, arrives_at=arrives_at, balance_external_ids=balance_external_ids):
            return Result.ok(convert_state(status, seq, occurred_at, replace(state.detail, arrives_at=arrives_at, balance_external_ids=balance_external_ids)))
        case _:
            return Result.err(HistoryCorruptedError(f"event={type(envelope.event).__name__} not acceptable in state={type(state).__name__} aggregate_id={envelope.aggregate_id} seq={seq}"))


def convert_state(status: PayoutStatus, seq: int, occurred_at: datetime, detail: PayoutDetail) -> PayoutState:
    match status:
        case PayoutStatus.PENDING | PayoutStatus.IN_TRANSIT:
            return OpenPayout(status=status, seq=seq, last_occurred_at=occurred_at, detail=detail)
        case PayoutStatus.PAID | PayoutStatus.FAILED | PayoutStatus.CANCELED:
            return ClosedPayout(status=status, seq=seq, last_occurred_at=occurred_at, detail=detail)
        case _:
            assert_never(status)

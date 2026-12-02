from datetime import datetime
from myus.utils.common.result import Result, ValidateError
from myus.utils.enum.payment import PayoutStatus
from .event import PayoutEvent, PayoutOpened, PayoutUpdated
from .state import PayoutDetail, PayoutState


def accept_provider_state(state: PayoutState | None, status: PayoutStatus, detail: PayoutDetail, occurred_at: datetime) -> Result[list[PayoutEvent], ValidateError]:
    if state is None:
        return Result.ok([PayoutOpened(status=status, detail=detail)])

    if occurred_at < state.last_occurred_at:
        return Result.ok([])

    if status == state.status and detail.arrives_at == state.detail.arrives_at and detail.balance_external_ids == state.detail.balance_external_ids:
        return Result.ok([])

    return Result.ok([PayoutUpdated(status=status, arrives_at=detail.arrives_at, balance_external_ids=detail.balance_external_ids)])

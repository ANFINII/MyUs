from typing import assert_never
from myus.utils.common.result import Result, ValidateError, ValidationError
from .event import TransactionCaptured, TransactionEvent, TransactionRefunded
from .state import CapturedTransaction, RefundedTransaction, TransactionDetail, TransactionState


def capture(state: TransactionState | None, detail: TransactionDetail) -> Result[list[TransactionEvent], ValidateError]:
    match state:
        case None:
            return Result.ok([TransactionCaptured(detail=detail)])
        case CapturedTransaction() | RefundedTransaction():
            return Result.ok([])
        case _:
            assert_never(state)


def refund(state: TransactionState | None) -> Result[list[TransactionEvent], ValidateError]:
    match state:
        case None:
            return Result.err(ValidationError("Refund transaction not yet recorded"))
        case CapturedTransaction():
            return Result.ok([TransactionRefunded()])
        case RefundedTransaction():
            return Result.ok([])
        case _:
            assert_never(state)

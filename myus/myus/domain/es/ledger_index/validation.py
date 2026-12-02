from myus.utils.common.result import Result, ValidationError
from .data import LedgerEntryIndexData


def validate(obj: LedgerEntryIndexData) -> Result[None, ValidationError]:
    if len(obj.ledger_id) == 0:
        return Result.err(ValidationError("error.aggregateRequired"))

    if len(obj.idempotency_key) == 0:
        return Result.err(ValidationError("error.idempotencyKeyRequired"))

    return Result.ok(None)

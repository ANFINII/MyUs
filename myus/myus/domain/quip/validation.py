from myus.utils.common.result import Result, ValidationError
from .data import QuipData


QUIP_TEXT_MAX = 300


def validate(obj: QuipData) -> Result[None, ValidationError]:
    if len(obj.text.strip()) == 0:
        return Result.err(ValidationError("error.textRequired"))

    if len(obj.text) > QUIP_TEXT_MAX:
        return Result.err(ValidationError("error.textLength"))

    return Result.ok(None)

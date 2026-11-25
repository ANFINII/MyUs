from myus.utils.common.result import Result, ValidationError
from .data import ChatData
from ..common import MEDIA_TITLE_MAX


def validate(obj: ChatData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if obj.period is not None and obj.sale_period is not None and obj.sale_period >= obj.period:
        return Result.err(ValidationError("error.salePeriodAfterPeriod"))

    return Result.ok(None)

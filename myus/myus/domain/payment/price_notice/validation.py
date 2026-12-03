from myus.utils.common.result import Result, ValidationError
from .data import PriceNoticeData


def validate(obj: PriceNoticeData) -> Result[None, ValidationError]:
    if obj.subscription_id == 0:
        return Result.err(ValidationError("error.subscriptionRequired"))

    if obj.price_id == 0:
        return Result.err(ValidationError("error.priceRequired"))

    return Result.ok(None)

from myus.utils.common.result import Result, ValidationError
from .data import PriceExternalData


def validate(obj: PriceExternalData) -> Result[None, ValidationError]:
    if obj.price_id == 0:
        return Result.err(ValidationError("error.priceRequired"))

    if len(obj.external_id) == 0:
        return Result.err(ValidationError("error.externalIdRequired"))

    return Result.ok(None)

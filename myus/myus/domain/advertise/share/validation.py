from myus.utils.common.result import Result, ValidationError
from .data import AdvertiseShareData


def validate(obj: AdvertiseShareData) -> Result[None, ValidationError]:
    if obj.user_id == 0:
        return Result.err(ValidationError("error.userRequired"))

    if obj.amount < 0 or obj.transfer_amount < 0:
        return Result.err(ValidationError("error.amountInvalid"))

    return Result.ok(None)

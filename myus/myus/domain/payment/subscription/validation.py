from myus.utils.common.result import Result, ValidationError
from .data import SubscriptionData


def validate(obj: SubscriptionData) -> Result[None, ValidationError]:
    if obj.payment_customer_id == 0:
        return Result.err(ValidationError("error.customerRequired"))

    if len(obj.external_id) == 0:
        return Result.err(ValidationError("error.externalIdRequired"))

    return Result.ok(None)

from myus.utils.common.result import Result, ValidationError
from .data import SubscriptionData
from ..plan import get_plan


def validate(obj: SubscriptionData) -> Result[None, ValidationError]:
    if obj.payment_customer_id == 0:
        return Result.err(ValidationError("error.customerRequired"))

    if len(obj.external_id) == 0:
        return Result.err(ValidationError("error.externalIdRequired"))

    if len(obj.seller_id) == 0 and get_plan(obj.product_code) is None:
        return Result.err(ValidationError("error.planUnknown"))

    if obj.price.amount < 0:
        return Result.err(ValidationError("error.priceRange"))

    return Result.ok(None)

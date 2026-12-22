from datetime import datetime, timezone
from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.payment import SubscriptionStatus
from .data import SubscriptionData


def validate(obj: SubscriptionData) -> Result[None, ValidationError]:
    if obj.payment_customer_id == 0:
        return Result.err(ValidationError("error.customerRequired"))

    if len(obj.external_id) == 0:
        return Result.err(ValidationError("error.externalIdRequired"))

    return Result.ok(None)


def is_subscription_active(obj: SubscriptionData) -> bool:
    return obj.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)


def is_subscription_canceled(obj: SubscriptionData) -> bool:
    return obj.canceled_at != datetime.min.replace(tzinfo=timezone.utc)

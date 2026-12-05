from datetime import date
from myus.utils.common.result import Result, ValidationError


ANALYTICS_RANGE_MAX_DAYS = 365


def validate_analytics_range(counted_from: date | None, counted_to: date | None, today: date) -> Result[None, ValidationError]:
    if counted_from is None or counted_to is None:
        return Result.err(ValidationError("error.analyticsRange"))

    if counted_from > counted_to or counted_to > today:
        return Result.err(ValidationError("error.analyticsRange"))

    if (counted_to - counted_from).days + 1 > ANALYTICS_RANGE_MAX_DAYS:
        return Result.err(ValidationError("error.analyticsRange"))

    return Result.ok(None)

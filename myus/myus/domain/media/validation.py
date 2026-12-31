from datetime import datetime
from myus.utils.common.result import Result, ValidationError


def validate_published_at(published_at: datetime, now: datetime) -> Result[None, ValidationError]:
    if published_at.astimezone(now.tzinfo).date() < now.date():
        return Result.err(ValidationError("error.publishedAtPast"))

    return Result.ok(None)


def validate_update_published_at(old: datetime, new: datetime, now: datetime) -> Result[datetime, ValidationError]:
    if old > now:
        validate_ret = validate_published_at(new, now)
        if validate_ret.is_err:
            return Result.err(validate_ret.err_value)

        return Result.ok(new)

    if new.replace(second=0, microsecond=0) != old.replace(second=0, microsecond=0):
        return Result.err(ValidationError("error.publishedAtPassed"))

    return Result.ok(old)

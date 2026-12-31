from datetime import datetime
from myus.utils.common.result import Result, ValidationError


def validate_published_at(old: datetime | None, new: datetime, now: datetime) -> Result[datetime, ValidationError]:
    if old is not None and old <= now:
        if new.replace(second=0, microsecond=0) != old.replace(second=0, microsecond=0):
            return Result.err(ValidationError("error.publishedAtPassed"))

        return Result.ok(old)

    if new.astimezone(now.tzinfo).date() < now.date():
        return Result.err(ValidationError("error.publishedAtPast"))

    return Result.ok(new)

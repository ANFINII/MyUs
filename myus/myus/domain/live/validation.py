from datetime import datetime
from myus.utils.common.result import Result, ValidationError
from .usage.data import LiveUsageData


LIVE_BROADCAST_SECONDS_MAX = 5 * 60 * 60
LIVE_VIEWER_SECONDS_MAX = 30 * 60 * 60
LIVE_SHORT_SIDE_MAX = 720
LIVE_RECONNECT_SECONDS = 60
LIVE_ARCHIVE_WAIT_SECONDS = 24 * 60 * 60


def validate_starts_at(starts_at: datetime, now: datetime) -> Result[None, ValidationError]:
    if starts_at.astimezone(now.tzinfo).date() < now.date():
        return Result.err(ValidationError("error.liveStartsAtPast"))

    return Result.ok(None)


def validate_usage(usage: LiveUsageData) -> Result[None, ValidationError]:
    if usage.broadcast_seconds >= LIVE_BROADCAST_SECONDS_MAX or usage.viewer_seconds >= LIVE_VIEWER_SECONDS_MAX:
        return Result.err(ValidationError("error.liveLimit"))

    return Result.ok(None)

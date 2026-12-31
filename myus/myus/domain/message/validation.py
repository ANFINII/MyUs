from datetime import datetime
from myus.utils.common.result import Result, ValidationError
from .data import MessageData, MessagePollData


MESSAGE_TEXT_MAX = 50000
POLL_OPTION_MIN = 2
POLL_OPTION_MAX = 10
POLL_OPTION_TEXT_MAX = 100


def validate(obj: MessageData) -> Result[None, ValidationError]:
    if obj.poll is None:
        return Result.ok(None)

    if not POLL_OPTION_MIN <= len(obj.poll.options) <= POLL_OPTION_MAX:
        return Result.err(ValidationError("error.pollOptionCount"))

    if any(len(o.text.strip()) == 0 or len(o.text) > POLL_OPTION_TEXT_MAX for o in obj.poll.options):
        return Result.err(ValidationError("error.pollOptionText"))

    if not 1 <= obj.poll.vote_limit <= len(obj.poll.options):
        return Result.err(ValidationError("error.pollVoteLimit"))

    return Result.ok(None)


def validate_ends_at(ends_at: datetime | None, now: datetime) -> Result[None, ValidationError]:
    if ends_at is not None and ends_at <= now:
        return Result.err(ValidationError("error.pollEndsAtPast"))

    return Result.ok(None)


def is_poll_closed(obj: MessagePollData, now: datetime) -> bool:
    return obj.is_closed or (obj.ends_at is not None and obj.ends_at <= now)

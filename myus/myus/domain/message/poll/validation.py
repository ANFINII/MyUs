from myus.utils.common.result import Result, ValidationError
from .data import MessagePollData


POLL_OPTION_MIN = 2
POLL_OPTION_MAX = 10
POLL_OPTION_TEXT_MAX = 100


def validate(obj: MessagePollData) -> Result[None, ValidationError]:
    if not POLL_OPTION_MIN <= len(obj.options) <= POLL_OPTION_MAX:
        return Result.err(ValidationError("error.pollOptionCount"))

    if any(len(o.text.strip()) == 0 or len(o.text) > POLL_OPTION_TEXT_MAX for o in obj.options):
        return Result.err(ValidationError("error.pollOptionText"))

    return Result.ok(None)

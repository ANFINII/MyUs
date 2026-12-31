import re
from myus.utils.common.result import Result, ValidationError
from .data import HashtagData


HASHTAG_MAX_LENGTH = 30
ALLOWED_PATTERN = re.compile(r"^[ぁ-んァ-ヶー一-龯a-zA-Z]+$")


def validate(obj: HashtagData) -> Result[None, ValidationError]:
    return validate_name(obj.name)


def validate_name(name: str) -> Result[None, ValidationError]:
    if len(name) == 0 or len(name) > HASHTAG_MAX_LENGTH:
        return Result.err(ValidationError("error.nameLength"))

    if ALLOWED_PATTERN.match(name) is None:
        return Result.err(ValidationError("error.nameInvalid"))

    return Result.ok(None)

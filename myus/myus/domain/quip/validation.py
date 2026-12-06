from myus.utils.common.result import Result, ValidationError
from .data import QuipData


QUIP_TEXT_MAX = 300
QUIP_IMAGE_MAX_COUNT = 4


def validate(obj: QuipData) -> Result[None, ValidationError]:
    if len(obj.text.strip()) == 0 and len(obj.images) == 0:
        return Result.err(ValidationError("error.textRequired"))

    if len(obj.text) > QUIP_TEXT_MAX:
        return Result.err(ValidationError("error.textLength"))

    return validate_image_count(len(obj.images))


def validate_image_count(count: int) -> Result[None, ValidationError]:
    if count > QUIP_IMAGE_MAX_COUNT:
        return Result.err(ValidationError("error.imageLimit"))

    return Result.ok(None)

from myus.utils.common.result import Result, ValidationError
from .data import PictureData
from ..common import MEDIA_HASHTAG_MAX, MEDIA_TITLE_MAX


PICTURE_IMAGE_MAX_COUNT = 5


def validate(obj: PictureData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if len(obj.hashtags) > MEDIA_HASHTAG_MAX:
        return Result.err(ValidationError("error.hashtagLimit"))

    if len(obj.images) == 0:
        return Result.err(ValidationError("error.imageRequired"))

    if len(obj.images) > PICTURE_IMAGE_MAX_COUNT:
        return Result.err(ValidationError("error.imageLimit"))

    return Result.ok(None)

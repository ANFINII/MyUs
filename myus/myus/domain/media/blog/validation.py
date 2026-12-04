from myus.utils.common.result import Result, ValidationError
from .data import BlogData
from ..common import MEDIA_HASHTAG_MAX, MEDIA_TITLE_MAX


def validate(obj: BlogData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if len(obj.hashtags) > MEDIA_HASHTAG_MAX:
        return Result.err(ValidationError("error.hashtagLimit"))

    return Result.ok(None)

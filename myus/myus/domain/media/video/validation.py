from myus.utils.common.result import Result, ValidationError
from myus.utils.constants.upload import VideoProbeData
from myus.utils.enum.media import VideoType
from .data import VideoData
from ..common import MEDIA_HASHTAG_MAX, MEDIA_TITLE_MAX


SHORT_MAX_SECONDS = 180


def validate(obj: VideoData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if len(obj.hashtags) > MEDIA_HASHTAG_MAX:
        return Result.err(ValidationError("error.hashtagLimit"))

    if len(obj.video) == 0 and obj.type != VideoType.LIVE:
        return Result.err(ValidationError("error.videoRequired"))

    return Result.ok(None)


def validate_short(data: VideoProbeData) -> Result[None, ValidationError]:
    if data.duration > SHORT_MAX_SECONDS:
        return Result.err(ValidationError("error.shortDurationLimit"))

    if data.height <= data.width:
        return Result.err(ValidationError("error.shortPortraitRequired"))

    return Result.ok(None)

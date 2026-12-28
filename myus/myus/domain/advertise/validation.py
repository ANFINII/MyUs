from typing import assert_never
from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.advertise import AdType
from .data import AdvertiseData


AD_WEEKS = [1, 2, 4]
AD_ALL_VIDEO_MAX_SECONDS = 300
AD_ONE_VIDEO_MAX_SECONDS = 30


def ad_video_max_seconds(type: AdType) -> int:
    match type:
        case AdType.ALL:
            return AD_ALL_VIDEO_MAX_SECONDS
        case AdType.ONE:
            return AD_ONE_VIDEO_MAX_SECONDS
        case _:
            assert_never(type)


def validate(obj: AdvertiseData) -> Result[None, ValidationError]:
    if obj.type == AdType.ALL and obj.weeks not in AD_WEEKS:
        return Result.err(ValidationError("error.adWeeksInvalid"))

    if obj.type == AdType.ALL and len(obj.regions) == 0:
        return Result.err(ValidationError("error.adRegionsRequired"))

    if obj.type == AdType.ALL and len(obj.ages) == 0:
        return Result.err(ValidationError("error.adAgesRequired"))

    if obj.type == AdType.ALL and obj.price.amount <= 0:
        return Result.err(ValidationError("error.adPriceFailed"))

    return Result.ok(None)

from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.advertise import AdType
from .data import AdvertiseData


AD_WEEKS = [1, 2, 4]
AD_VIDEO_MAX_SECONDS = 300


def validate(obj: AdvertiseData) -> Result[None, ValidationError]:
    if obj.type == AdType.ALL and obj.weeks not in AD_WEEKS:
        return Result.err(ValidationError("error.advertiseWeeks"))

    if obj.type == AdType.ALL and len(obj.regions) == 0:
        return Result.err(ValidationError("error.advertiseRegions"))

    if obj.type == AdType.ALL and obj.price.amount <= 0:
        return Result.err(ValidationError("error.advertisePrice"))

    return Result.ok(None)

from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.advertise import AdvertiseType
from .data import AdvertiseData


ADVERTISE_WEEKS = [1, 2, 4]
ADVERTISE_VIDEO_MAX_SECONDS = 300


def validate(obj: AdvertiseData) -> Result[None, ValidationError]:
    if obj.type == AdvertiseType.ALL and obj.weeks not in ADVERTISE_WEEKS:
        return Result.err(ValidationError("error.advertiseWeeks"))

    if obj.type == AdvertiseType.ALL and len(obj.regions) == 0:
        return Result.err(ValidationError("error.advertiseRegions"))

    if obj.type == AdvertiseType.ALL and obj.price.amount <= 0:
        return Result.err(ValidationError("error.advertisePrice"))

    return Result.ok(None)

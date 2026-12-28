from datetime import date, timedelta
from myus.utils.common.result import Result, ValidationError
from .data import ChatData
from ..common import MEDIA_HASHTAG_MAX, MEDIA_TITLE_MAX

CHAT_SALE_GAP_DAYS = 30


def validate(obj: ChatData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if len(obj.hashtags) > MEDIA_HASHTAG_MAX:
        return Result.err(ValidationError("error.hashtagLimit"))

    if obj.ends_on is not None and obj.sale_ends_on is not None and obj.sale_ends_on > obj.ends_on - timedelta(days=CHAT_SALE_GAP_DAYS):
        return Result.err(ValidationError("error.salePeriodAfterPeriod"))

    return Result.ok(None)


def is_chat_ended(obj: ChatData, today: date) -> bool:
    return obj.ends_on is not None and obj.ends_on < today

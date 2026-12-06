from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.analytics import AnalyticsAiTarget
from .data import AnalyticsAiHistoryData


ANALYTICS_AI_HISTORY_TEXT_MAX = 10000


def validate(obj: AnalyticsAiHistoryData) -> Result[None, ValidationError]:
    if obj.text == "" or len(obj.text) > ANALYTICS_AI_HISTORY_TEXT_MAX:
        return Result.err(ValidationError("error.aiTextLength"))

    if (obj.target == AnalyticsAiTarget.MEDIA) != (obj.media_ulid != ""):
        return Result.err(ValidationError("error.aiTarget"))

    return Result.ok(None)

from django_ulid.models import ulid
from myus.db.models.analytics import AnalyticsAiHistory
from myus.domain.analytics.ai.data import AnalyticsAiHistoryData
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.analytics import AnalyticsAiTarget


def convert_data(obj: AnalyticsAiHistory) -> AnalyticsAiHistoryData:
    return AnalyticsAiHistoryData(
        id=obj.id,
        ulid=obj.ulid,
        user_id=obj.user_id,
        target=AnalyticsAiTarget(obj.target),
        media_ulid=obj.media_ulid,
        provider=AiProvider(obj.provider),
        model=obj.model,
        text=obj.text,
        created_at=obj.created_at,
    )


def marshal_data(data: AnalyticsAiHistoryData) -> AnalyticsAiHistory:
    return AnalyticsAiHistory(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        user_id=data.user_id,
        target=data.target,
        media_ulid=data.media_ulid,
        provider=data.provider,
        model=data.model,
        text=data.text,
        created_at=data.created_at,
    )

from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.analytics import AnalyticsAiTarget


@dataclass(frozen=True, slots=True)
class AnalyticsAiHistoryData:
    id: int
    ulid: str
    user_id: int
    target: AnalyticsAiTarget
    media_ulid: str
    provider: AiProvider
    model: str
    text: str
    created_at: datetime

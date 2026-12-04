from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.analytics import AnalyticsObjectType


@dataclass(frozen=True, slots=True)
class AnalyticsData:
    id: int
    owner_id: int
    channel_id: int | None
    category_id: int | None
    object_type: AnalyticsObjectType
    object_id: int
    published_at: datetime
    deleted_at: datetime | None

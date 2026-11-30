from dataclasses import dataclass
from datetime import date
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric


@dataclass(frozen=True, slots=True)
class AnalyticsCountData:
    id: int
    owner_id: int
    object_id: int
    object_type: AnalyticsObjectType
    metric: AnalyticsMetric
    count: int
    counted_on: date


@dataclass(frozen=True, slots=True)
class AnalyticsDayTotalData:
    metric: AnalyticsMetric
    count: int
    counted_on: date


@dataclass(frozen=True, slots=True)
class AnalyticsObjectTotalData:
    object_id: int
    object_type: AnalyticsObjectType
    count: int

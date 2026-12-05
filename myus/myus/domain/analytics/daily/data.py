from dataclasses import dataclass
from datetime import date
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource


@dataclass(frozen=True, slots=True)
class AnalyticsDailyData:
    id: int
    analytics_id: int
    metric: AnalyticsMetric
    source: AnalyticsSource | None
    position: int
    count: int
    counted_on: date


@dataclass(frozen=True, slots=True)
class AnalyticsObjectTotalData:
    object_type: AnalyticsObjectType
    object_id: int
    count: int


@dataclass(frozen=True, slots=True)
class AnalyticsPositionTotalData:
    position: int
    count: int


@dataclass(frozen=True, slots=True)
class AnalyticsSourceTotalData:
    source: AnalyticsSource
    count: int


@dataclass(frozen=True, slots=True)
class AnalyticsSourceDayTotalData:
    source: AnalyticsSource
    count: int
    counted_on: date

from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True, slots=True)
class AnalyticsViewerData:
    id: int
    analytics_id: int
    user_id: int
    viewed_on: date


@dataclass(frozen=True, slots=True)
class AnalyticsViewerDaysTotalData:
    days: int
    count: int


@dataclass(frozen=True, slots=True)
class AnalyticsViewerBornTotalData:
    born_on: date
    count: int

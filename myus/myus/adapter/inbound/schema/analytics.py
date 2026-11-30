from datetime import date
from pydantic import BaseModel
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType


class AnalyticsSeriesOut(BaseModel):
    metric: AnalyticsMetric
    previous_total: int
    counts: list[int]


class AnalyticsEarningOut(BaseModel):
    currency: Currency
    previous_total: int
    counts: list[int]


class AnalyticsWorkOut(BaseModel):
    ulid: str
    media_type: MediaType
    title: str
    image: str
    period_view_count: int
    view_count: int


class AnalyticsOut(BaseModel):
    counted_from: date
    counted_to: date
    series: list[AnalyticsSeriesOut]
    works: list[AnalyticsWorkOut]
    earning: AnalyticsEarningOut | None

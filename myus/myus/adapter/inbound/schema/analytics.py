from datetime import date, datetime
from pydantic import BaseModel
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsSource
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType


class AnalyticsSeriesOut(BaseModel):
    metric: AnalyticsMetric
    previous_total: int
    counts: list[int]


class AnalyticsSourceOut(BaseModel):
    source: AnalyticsSource
    count: int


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
    userpage: AnalyticsSeriesOut
    series: list[AnalyticsSeriesOut]
    sources: list[AnalyticsSourceOut]
    works: list[AnalyticsWorkOut]
    earning: AnalyticsEarningOut | None


class AnalyticsMediaOut(BaseModel):
    ulid: str
    media_type: MediaType
    title: str
    image: str
    view_count: int
    like_count: int
    published_at: datetime
    counted_from: date
    counted_to: date
    series: list[AnalyticsSeriesOut]
    sources: list[AnalyticsSourceOut]
    retention: list[int]

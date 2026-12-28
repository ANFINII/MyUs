from datetime import date, datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.analytics.ai.validation import ANALYTICS_AI_HISTORY_TEXT_MAX
from myus.domain.analytics.interface import IMPRESSION_ITEMS_MAX, RETENTION_POSITIONS
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.analytics import AnalyticsAiTarget, AnalyticsCompareMetric, AnalyticsMetric, AnalyticsSource, AnalyticsPeriod
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType


class AnalyticsIn(BaseModel):
    period: AnalyticsPeriod
    media_type: MediaType | None = None
    counted_from: date | None = None
    counted_to: date | None = None
    provider: AiProvider | None = None


class AnalyticsWatchIn(BaseModel):
    ulid: str
    media_type: MediaType
    seconds: Annotated[int, Field(ge=0, le=60)]
    positions: Annotated[list[Annotated[int, Field(ge=0, lt=RETENTION_POSITIONS)]], Field(max_length=RETENTION_POSITIONS)]


class AnalyticsImpressionItemIn(BaseModel):
    ulid: str
    media_type: MediaType


class AnalyticsImpressionIn(BaseModel):
    source: AnalyticsSource
    items: Annotated[list[AnalyticsImpressionItemIn], Field(max_length=IMPRESSION_ITEMS_MAX)]


class AnalyticsSeriesOut(BaseModel):
    metric: AnalyticsMetric
    previous_counts: list[int]
    counts: list[int]


class AnalyticsSourceOut(BaseModel):
    source: AnalyticsSource
    count: int
    counts: list[int]


class AnalyticsEarningOut(BaseModel):
    currency: Currency
    previous_counts: list[int]
    counts: list[int]


class AnalyticsWorkOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    period_view_count: int
    view_count: int


class AnalyticsSaleOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    sale_count: int
    amount: int


class AnalyticsCompareIn(BaseModel):
    metric: AnalyticsCompareMetric
    provider: AiProvider | None = None


class AnalyticsPostOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    published_at: datetime


class AnalyticsCompareWorkOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    published_at: datetime
    counts: list[int]


class AnalyticsCompareOut(BaseModel):
    works: list[AnalyticsCompareWorkOut]


class AnalyticsViewerLayerOut(BaseModel):
    once: int
    occasional: int
    frequent: int


class AnalyticsOut(BaseModel):
    counted_from: date
    counted_to: date
    userpage: AnalyticsSeriesOut
    series: list[AnalyticsSeriesOut]
    viewer_layer: AnalyticsViewerLayerOut
    previous_viewer_layer: AnalyticsViewerLayerOut
    viewer_age: list[int]
    previous_viewer_age: list[int]
    view_hours: list[int]
    sources: list[AnalyticsSourceOut]
    works: list[AnalyticsWorkOut]
    sales: list[AnalyticsSaleOut]
    posts: list[AnalyticsPostOut]
    earning: AnalyticsEarningOut | None


class AnalyticsMediaOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    view_count: int
    like_count: int
    published_at: datetime
    counted_from: date
    counted_to: date
    series: list[AnalyticsSeriesOut]
    sources: list[AnalyticsSourceOut]
    retention: list[int]
    average_retention: list[int]


class AnalyticsAiOut(BaseModel):
    provider: AiProvider
    model: str
    text: str


class AnalyticsAiHistoryIn(BaseModel):
    target: AnalyticsAiTarget
    media_ulid: str


class AnalyticsAiHistoryCreateIn(BaseModel):
    target: AnalyticsAiTarget
    media_ulid: str
    provider: AiProvider
    model: str
    text: str = Field(max_length=ANALYTICS_AI_HISTORY_TEXT_MAX)


class AnalyticsAiHistoryOut(BaseModel):
    ulid: str
    target: AnalyticsAiTarget
    media_ulid: str
    provider: AiProvider
    model: str
    text: str
    created_at: datetime

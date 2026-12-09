from dataclasses import dataclass
from datetime import date, datetime
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.analytics import AnalyticsAiTarget, AnalyticsMetric, AnalyticsSource
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class AnalyticsSeriesDTO:
    metric: AnalyticsMetric
    previous_counts: list[int]
    counts: list[int]


@dataclass(frozen=True, slots=True)
class AnalyticsSourceDTO:
    source: AnalyticsSource
    count: int
    counts: list[int]


@dataclass(frozen=True, slots=True)
class AnalyticsEarningDTO:
    currency: Currency
    previous_counts: list[int]
    counts: list[int]


@dataclass(frozen=True, slots=True)
class AnalyticsWorkDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    period_view_count: int
    view_count: int


@dataclass(frozen=True, slots=True)
class AnalyticsSaleDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    sale_count: int
    amount: int


@dataclass(frozen=True, slots=True)
class AnalyticsPostDTO:
    media_type: MediaType
    ulid: str
    title: str
    published_at: datetime


@dataclass(frozen=True, slots=True)
class AnalyticsCompareWorkDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    published_at: datetime
    counts: list[int]


@dataclass(frozen=True, slots=True)
class AnalyticsViewerLayerDTO:
    once: int
    occasional: int
    frequent: int


@dataclass(frozen=True, slots=True)
class AnalyticsDTO:
    counted_from: date
    counted_to: date
    userpage: AnalyticsSeriesDTO
    series: list[AnalyticsSeriesDTO]
    viewer_layer: AnalyticsViewerLayerDTO
    previous_viewer_layer: AnalyticsViewerLayerDTO
    viewer_age: list[int]
    previous_viewer_age: list[int]
    view_hours: list[int]
    sources: list[AnalyticsSourceDTO]
    works: list[AnalyticsWorkDTO]
    sales: list[AnalyticsSaleDTO]
    posts: list[AnalyticsPostDTO]
    earning: AnalyticsEarningDTO | None


@dataclass(frozen=True, slots=True)
class AnalyticsMediaDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    view_count: int
    like_count: int
    published_at: datetime
    counted_from: date
    counted_to: date
    series: list[AnalyticsSeriesDTO]
    sources: list[AnalyticsSourceDTO]
    retention: list[int]
    average_retention: list[int]


@dataclass(frozen=True, slots=True)
class AnalyticsAiDTO:
    provider: AiProvider
    model: str
    text: str


@dataclass(frozen=True, slots=True)
class AnalyticsAiHistoryCreateDTO:
    target: AnalyticsAiTarget
    media_ulid: str
    provider: AiProvider
    model: str
    text: str

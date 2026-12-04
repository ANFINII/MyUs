from myus.db.models.analytics import Analytics, AnalyticsDaily, AnalyticsViewer
from myus.domain.analytics.data import AnalyticsData, AnalyticsDailyData, AnalyticsViewerData
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource


def convert_data(obj: Analytics) -> AnalyticsData:
    return AnalyticsData(
        id=obj.id,
        owner_id=obj.owner_id,
        channel_id=obj.channel_id,
        category_id=obj.category_id,
        object_type=AnalyticsObjectType(obj.object_type),
        object_id=obj.object_id,
        published_at=obj.published_at,
        deleted_at=obj.deleted_at,
    )


def marshal_data(data: AnalyticsData) -> Analytics:
    return Analytics(
        id=data.id if data.id != 0 else None,
        owner_id=data.owner_id,
        channel_id=data.channel_id,
        category_id=data.category_id,
        object_type=data.object_type.value,
        object_id=data.object_id,
        published_at=data.published_at,
        deleted_at=data.deleted_at,
    )


def convert_daily_data(obj: AnalyticsDaily) -> AnalyticsDailyData:
    return AnalyticsDailyData(
        id=obj.id,
        analytics_id=obj.analytics_id,
        metric=AnalyticsMetric(obj.metric),
        source=AnalyticsSource(obj.source) if obj.source != "" else None,
        position=obj.position,
        count=obj.count,
        counted_on=obj.counted_on,
    )


def convert_viewer_data(obj: AnalyticsViewer) -> AnalyticsViewerData:
    return AnalyticsViewerData(
        id=obj.id,
        analytics_id=obj.analytics_id,
        user_id=obj.user_id,
        viewed_on=obj.viewed_on,
    )


def marshal_viewer_data(data: AnalyticsViewerData) -> AnalyticsViewer:
    return AnalyticsViewer(
        id=data.id if data.id != 0 else None,
        analytics_id=data.analytics_id,
        user_id=data.user_id,
        viewed_on=data.viewed_on,
    )

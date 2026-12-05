from myus.db.models.analytics import AnalyticsDaily
from myus.domain.analytics.daily.data import AnalyticsDailyData
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsSource


def convert_data(obj: AnalyticsDaily) -> AnalyticsDailyData:
    return AnalyticsDailyData(
        id=obj.id,
        analytics_id=obj.analytics_id,
        metric=AnalyticsMetric(obj.metric),
        source=AnalyticsSource(obj.source) if obj.source != "" else None,
        position=obj.position,
        count=obj.count,
        counted_on=obj.counted_on,
    )

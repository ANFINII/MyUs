from myus.db.models.analytics import AnalyticsCount
from myus.domain.analytics.data import AnalyticsCountData
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsSource


def convert_data(obj: AnalyticsCount) -> AnalyticsCountData:
    return AnalyticsCountData(
        id=obj.id,
        analytics_id=obj.analytics_id,
        metric=AnalyticsMetric(obj.metric),
        source=AnalyticsSource(obj.source) if obj.source != "" else None,
        position=obj.position,
        count=obj.count,
        counted_on=obj.counted_on,
    )

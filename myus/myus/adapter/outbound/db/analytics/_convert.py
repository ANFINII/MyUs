from myus.db.models.analytics import AnalyticsCount
from myus.domain.analytics.data import AnalyticsCountData
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource


def convert_data(obj: AnalyticsCount) -> AnalyticsCountData:
    return AnalyticsCountData(
        id=obj.id,
        owner_id=obj.owner_id,
        object_id=obj.object_id,
        object_type=AnalyticsObjectType(obj.object_type),
        metric=AnalyticsMetric(obj.metric),
        source=AnalyticsSource(obj.source) if obj.source != "" else None,
        position=obj.position,
        count=obj.count,
        counted_on=obj.counted_on,
    )

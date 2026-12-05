from myus.db.models.analytics import AnalyticsViewer
from myus.domain.analytics.viewer.data import AnalyticsViewerData


def convert_data(obj: AnalyticsViewer) -> AnalyticsViewerData:
    return AnalyticsViewerData(
        id=obj.id,
        analytics_id=obj.analytics_id,
        user_id=obj.user_id,
        viewed_on=obj.viewed_on,
    )


def marshal_data(data: AnalyticsViewerData) -> AnalyticsViewer:
    return AnalyticsViewer(
        id=data.id if data.id != 0 else None,
        analytics_id=data.analytics_id,
        user_id=data.user_id,
        viewed_on=data.viewed_on,
    )

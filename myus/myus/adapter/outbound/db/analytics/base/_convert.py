from myus.db.models.analytics import Analytics
from myus.domain.analytics.base.data import AnalyticsData
from myus.utils.enum.analytics import AnalyticsObjectType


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

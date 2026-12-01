from myus.db.models.analytics import ViewLog
from myus.domain.view_log.data import ViewLogData
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType


def convert_data(obj: ViewLog) -> ViewLogData:
    return ViewLogData(
        id=obj.id,
        category_id=obj.category_id or 0,
        media_type=MediaType(obj.media_type),
        region=Region(obj.region) if obj.region is not None else None,
        created_at=obj.created_at,
    )


def marshal_data(data: ViewLogData) -> ViewLog:
    return ViewLog(
        id=data.id if data.id != 0 else None,
        category_id=data.category_id if data.category_id != 0 else None,
        media_type=data.media_type.value,
        region=data.region.value if data.region is not None else None,
        created_at=data.created_at,
    )

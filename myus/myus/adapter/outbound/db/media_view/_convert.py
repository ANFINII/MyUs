from myus.db.models.common import MediaView
from myus.domain.media_view.data import MediaViewData
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType


def convert_data(obj: MediaView) -> MediaViewData:
    return MediaViewData(
        id=obj.id,
        media_type=MediaType(obj.media_type),
        category_id=obj.category_id or 0,
        region=Region(obj.region) if obj.region is not None else None,
        created_at=obj.created_at,
    )


def marshal_data(data: MediaViewData) -> MediaView:
    return MediaView(
        id=data.id if data.id != 0 else None,
        media_type=data.media_type.value,
        category_id=data.category_id if data.category_id != 0 else None,
        region=data.region.value if data.region is not None else None,
        created_at=data.created_at,
    )

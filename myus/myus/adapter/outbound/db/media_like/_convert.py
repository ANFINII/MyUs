from myus.db.models.interaction import MediaLike
from myus.domain.media_like.data import MediaLikeData
from myus.utils.enum.media import MediaType


def convert_data(obj: MediaLike) -> MediaLikeData:
    return MediaLikeData(
        id=obj.id,
        user_id=obj.user_id,
        media_type=MediaType(obj.media_type),
        object_id=obj.object_id,
        created_at=obj.created_at,
    )


def marshal_data(data: MediaLikeData) -> MediaLike:
    return MediaLike(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        media_type=data.media_type,
        object_id=data.object_id,
    )

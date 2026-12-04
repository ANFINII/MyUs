from myus.db.models.interaction import Like
from myus.domain.like.data import LikeData
from myus.utils.enum.like import LikeObjectType


def convert_data(obj: Like) -> LikeData:
    return LikeData(
        id=obj.id,
        user_id=obj.user_id,
        object_type=LikeObjectType(obj.object_type),
        object_id=obj.object_id,
        created_at=obj.created_at,
    )


def marshal_data(data: LikeData) -> Like:
    return Like(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        object_type=data.object_type,
        object_id=data.object_id,
    )

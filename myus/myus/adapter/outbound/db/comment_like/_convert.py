from myus.db.models.interaction import CommentLike
from myus.domain.comment_like.data import CommentLikeData


def convert_data(obj: CommentLike) -> CommentLikeData:
    return CommentLikeData(
        id=obj.id,
        user_id=obj.user_id,
        comment_id=obj.comment_id,
        created_at=obj.created_at,
    )


def marshal_data(data: CommentLikeData) -> CommentLike:
    return CommentLike(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        comment_id=data.comment_id,
    )

from myus.db.models.interaction import QuipRepost
from myus.domain.quip.repost.data import QuipRepostData


def convert_data(obj: QuipRepost) -> QuipRepostData:
    return QuipRepostData(
        id=obj.id,
        user_id=obj.user_id,
        quip_id=obj.quip_id,
        created_at=obj.created_at,
    )


def marshal_data(data: QuipRepostData) -> QuipRepost:
    return QuipRepost(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        quip_id=data.quip_id,
    )

from myus.db.models.interaction import QuipBookmark
from myus.domain.quip.bookmark.data import QuipBookmarkData


def convert_data(obj: QuipBookmark) -> QuipBookmarkData:
    return QuipBookmarkData(
        id=obj.id,
        user_id=obj.user_id,
        quip_id=obj.quip_id,
        created_at=obj.created_at,
    )


def marshal_data(data: QuipBookmarkData) -> QuipBookmark:
    return QuipBookmark(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        quip_id=data.quip_id,
    )

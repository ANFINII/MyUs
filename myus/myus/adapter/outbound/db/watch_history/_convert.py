from myus.db.models.collection import WatchHistory
from myus.domain.watch_history.data import WatchHistoryData
from myus.utils.enum.media import MediaType


def convert_data(obj: WatchHistory) -> WatchHistoryData:
    return WatchHistoryData(
        id=obj.id,
        user_id=obj.user_id,
        media_type=MediaType(obj.media_type),
        object_id=obj.object_id,
        seconds=obj.seconds,
        watched_at=obj.watched_at,
    )


def marshal_data(data: WatchHistoryData) -> WatchHistory:
    return WatchHistory(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        media_type=data.media_type,
        object_id=data.object_id,
        seconds=data.seconds,
        watched_at=data.watched_at,
    )

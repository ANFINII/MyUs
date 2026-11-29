from myus.db.models.watch_later import WatchLater
from myus.domain.watch_later.data import WatchLaterData


def convert_data(obj: WatchLater) -> WatchLaterData:
    return WatchLaterData(
        id=obj.id,
        user_id=obj.user_id,
        video_id=obj.video_id,
    )


def marshal_data(data: WatchLaterData) -> WatchLater:
    return WatchLater(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        video_id=data.video_id,
    )

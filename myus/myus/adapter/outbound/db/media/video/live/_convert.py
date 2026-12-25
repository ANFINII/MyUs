from myus.db.models.media import VideoLive
from myus.domain.media.video.live.data import VideoLiveData


def convert_data(obj: VideoLive) -> VideoLiveData:
    return VideoLiveData(
        id=obj.id,
        video_id=obj.video_id,
        live_id=obj.live_id,
    )


def marshal_data(data: VideoLiveData) -> VideoLive:
    return VideoLive(
        id=data.id if data.id != 0 else None,
        video_id=data.video_id,
        live_id=data.live_id,
    )

from myus.db.models.live import Live
from myus.domain.live.data import LiveData
from myus.utils.enum.media import LiveStopReason


def convert_data(obj: Live) -> LiveData:
    owner = obj.channel.owner
    return LiveData(
        id=obj.id,
        channel_id=obj.channel_id,
        channel_ulid=obj.channel.ulid,
        owner_id=owner.id,
        channel_arn=obj.channel_arn,
        ingest_endpoint=obj.ingest_endpoint,
        playback_url=obj.playback_url,
        stream_id=obj.stream_id,
        stop_reason=LiveStopReason(obj.stop_reason),
        viewer_count=obj.viewer_count,
        is_owner_banned=owner.banned_at is not None or not owner.is_active,
        starts_at=obj.starts_at,
        stopped_at=obj.stopped_at,
        started_at=obj.started_at,
        ended_at=obj.ended_at,
        checked_at=obj.checked_at,
        archived_at=obj.archived_at,
    )


def marshal_data(data: LiveData) -> Live:
    return Live(
        id=data.id if data.id != 0 else None,
        channel_id=data.channel_id,
        channel_arn=data.channel_arn,
        ingest_endpoint=data.ingest_endpoint,
        playback_url=data.playback_url,
        stream_id=data.stream_id,
        stop_reason=data.stop_reason,
        viewer_count=data.viewer_count,
        starts_at=data.starts_at,
        stopped_at=data.stopped_at,
        started_at=data.started_at,
        ended_at=data.ended_at,
        checked_at=data.checked_at,
        archived_at=data.archived_at,
    )

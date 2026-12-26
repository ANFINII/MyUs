from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import LiveStopReason


@dataclass(frozen=True, slots=True)
class LiveData:
    id: int
    channel_id: int
    channel_ulid: str
    owner_id: int
    channel_arn: str
    ingest_endpoint: str
    playback_url: str
    stream_id: str
    stop_reason: LiveStopReason
    viewer_count: int
    is_owner_banned: bool
    starts_at: datetime
    stopped_at: datetime | None
    started_at: datetime | None
    ended_at: datetime | None
    checked_at: datetime | None
    archived_at: datetime | None

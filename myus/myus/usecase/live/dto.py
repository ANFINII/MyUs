from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import LiveStatus, LiveStopReason


@dataclass(frozen=True, slots=True)
class LiveCreateDTO:
    channel_ulid: str
    category_ulid: str
    title: str
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    starts_at: datetime


@dataclass(frozen=True, slots=True)
class LiveOwnerDTO:
    status: LiveStatus
    stop_reason: LiveStopReason
    ingest_url: str
    stream_key: str
    broadcast_seconds: int
    broadcast_seconds_max: int
    viewer_seconds: int
    viewer_seconds_max: int
    starts_at: datetime


@dataclass(frozen=True, slots=True)
class LivePlaybackDTO:
    status: LiveStatus
    url: str
    viewer_count: int
    starts_at: datetime

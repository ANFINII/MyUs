from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import LiveStatus, LiveStopReason
from ..common.schema import Title


class LiveCreateIn(BaseModel):
    channel_ulid: str
    category_ulid: str
    title: Title
    content: str
    is_limited: bool
    is_published: bool
    published_at: datetime
    starts_at: datetime


class LiveOwnerOut(BaseModel):
    status: LiveStatus
    stop_reason: LiveStopReason
    ingest_url: str
    stream_key: str
    broadcast_seconds: int
    broadcast_seconds_max: int
    viewer_seconds: int
    viewer_seconds_max: int
    starts_at: datetime


class LivePlaybackOut(BaseModel):
    status: LiveStatus
    url: str
    viewer_count: int
    starts_at: datetime


class LiveConfigOut(BaseModel):
    is_enabled: bool

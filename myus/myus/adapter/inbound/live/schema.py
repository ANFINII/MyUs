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
    starts_at: datetime
    ingest_url: str
    stream_key: str
    broadcast_seconds: int
    broadcast_seconds_max: int
    viewer_seconds: int
    viewer_seconds_max: int


class LivePlaybackOut(BaseModel):
    status: LiveStatus
    starts_at: datetime
    viewer_count: int
    url: str


class LiveConfigOut(BaseModel):
    is_enabled: bool

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class ChannelData:
    id: int
    ulid: str
    avatar: str
    name: str
    description: str
    subscriber_count: int
    is_default: bool
    ad_share_started_at: datetime | None
    archived_at: datetime | None
    created_at: datetime
    owner: ChannelOwnerData


@dataclass(frozen=True, slots=True)
class ChannelOwnerData:
    id: int
    ulid: str
    nickname: str
    avatar: str
    banned_at: datetime | None

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ChannelData:
    id: int
    ulid: str
    owner_id: int
    owner_ulid: str
    owner_nickname: str
    owner_avatar: str
    avatar: str
    name: str
    description: str
    is_default: bool
    subscriber_count: int

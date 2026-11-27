from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ChannelData:
    id: int
    ulid: str
    owner_id: int
    owner_ulid: str
    avatar: str
    name: str
    description: str
    subscriber_count: int
    is_default: bool

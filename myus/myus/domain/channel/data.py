from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ChannelOwnerData:
    id: int
    ulid: str
    nickname: str
    avatar: str


@dataclass(frozen=True, slots=True)
class ChannelData:
    id: int
    ulid: str
    owner: ChannelOwnerData
    avatar: str
    name: str
    description: str
    is_default: bool
    subscriber_count: int

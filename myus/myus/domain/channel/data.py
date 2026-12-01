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
    avatar: str
    name: str
    description: str
    subscriber_count: int
    is_default: bool
    owner: ChannelOwnerData

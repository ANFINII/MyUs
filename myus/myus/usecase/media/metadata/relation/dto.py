from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import MediaType
from ...dto import HomeDTO


@dataclass(frozen=True, slots=True)
class RelationItemDTO:
    media_type: MediaType
    ulid: str
    title: str


@dataclass(frozen=True, slots=True)
class RelationParentDetailDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str
    channel_avatar: str
    published_at: datetime


@dataclass(frozen=True, slots=True)
class RelationDTO:
    count: int
    parents: list[RelationItemDTO]


@dataclass(frozen=True, slots=True)
class RelationChildrenDTO:
    is_owner: bool
    parent: RelationParentDetailDTO
    children: HomeDTO


@dataclass(frozen=True, slots=True)
class RelationParentDTO:
    media_type: MediaType
    ulid: str

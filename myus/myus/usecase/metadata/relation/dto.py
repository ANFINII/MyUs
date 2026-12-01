from dataclasses import dataclass
from myus.utils.enum.media import MediaType
from ...media.dto import HomeDTO


@dataclass(frozen=True, slots=True)
class RelationItemDTO:
    media_type: MediaType
    ulid: str
    title: str


@dataclass(frozen=True, slots=True)
class RelationDTO:
    count: int
    parents: list[RelationItemDTO]


@dataclass(frozen=True, slots=True)
class RelationChildrenDTO:
    is_owner: bool
    parent: RelationItemDTO
    children: HomeDTO


@dataclass(frozen=True, slots=True)
class RelationParentDTO:
    media_type: MediaType
    ulid: str

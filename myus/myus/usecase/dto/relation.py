from dataclasses import dataclass
from myus.utils.enum.media import MediaType
from .media import HomeDTO


@dataclass(frozen=True, slots=True)
class RelationMediaDTO:
    media_type: MediaType
    ulid: str
    title: str


@dataclass(frozen=True, slots=True)
class RelationDetailDTO:
    count: int
    parents: list[RelationMediaDTO]


@dataclass(frozen=True, slots=True)
class RelationChildrenDTO:
    is_owner: bool
    parent: RelationMediaDTO
    children: HomeDTO


@dataclass(frozen=True, slots=True)
class RelationParentDTO:
    media_type: MediaType
    ulid: str

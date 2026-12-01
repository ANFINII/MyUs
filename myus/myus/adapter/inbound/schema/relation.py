from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.relation.validation import RELATION_PARENT_MAX_COUNT
from myus.utils.enum.media import MediaType
from ..media.schema import HomeOut


class RelationParentIn(BaseModel):
    media_type: MediaType
    ulid: str


class RelationIn(BaseModel):
    parents: Annotated[list[RelationParentIn], Field(max_length=RELATION_PARENT_MAX_COUNT)]


class RelationItemOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str


class RelationParentsOut(BaseModel):
    items: list[RelationItemOut]


class RelationOut(BaseModel):
    count: int
    parents: list[RelationItemOut]


class RelationChildrenOut(BaseModel):
    is_owner: bool
    parent: RelationItemOut
    children: HomeOut

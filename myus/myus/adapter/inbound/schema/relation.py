from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.relation.validation import RELATION_PARENT_MAX_COUNT
from myus.utils.enum.media import MediaType
from .media.output import HomeOut


class RelationParentIn(BaseModel):
    media_type: MediaType
    ulid: str


class RelationIn(BaseModel):
    parents: Annotated[list[RelationParentIn], Field(max_length=RELATION_PARENT_MAX_COUNT)]


class RelationMediaOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str


class RelationParentListOut(BaseModel):
    items: list[RelationMediaOut]


class RelationDetailOut(BaseModel):
    count: int
    parents: list[RelationMediaOut]


class RelationChildrenOut(BaseModel):
    is_owner: bool
    parent: RelationMediaOut
    children: HomeOut

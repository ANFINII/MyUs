from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.relation.validation import RELATION_PARENT_MAX_COUNT
from myus.utils.enum.media import MediaType
from ...schema import HomeOut


class RelationParentIn(BaseModel):
    media_type: MediaType
    ulid: str


class RelationIn(BaseModel):
    parents: Annotated[list[RelationParentIn], Field(max_length=RELATION_PARENT_MAX_COUNT)]


class RelationItemOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str


class RelationParentOut(BaseModel):
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str
    channel_avatar: str
    published_at: datetime


class RelationOut(BaseModel):
    count: int
    parents: list[RelationItemOut]


class RelationChildrenOut(BaseModel):
    is_owner: bool
    parent: RelationParentOut
    children: HomeOut

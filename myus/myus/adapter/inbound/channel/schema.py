from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field


class ChannelIn(BaseModel):
    name: Annotated[str, Field(max_length=100)]
    description: str


class ChannelArchiveIn(BaseModel):
    is_archived: bool


class ChannelOwnerOut(BaseModel):
    ulid: str
    nickname: str
    avatar: str


class ChannelOut(BaseModel):
    ulid: str
    avatar: str
    name: str
    description: str
    subscriber_count: int
    is_default: bool
    archived_at: datetime | None
    created_at: datetime
    owner: ChannelOwnerOut


ChannelsOut = list[ChannelOut]


class ChannelCreateOut(BaseModel):
    ulid: str


class SubscribeIn(BaseModel):
    channel_ulid: str
    is_subscribe: bool


class SubscribeOut(BaseModel):
    subscriber_count: int
    is_subscribe: bool

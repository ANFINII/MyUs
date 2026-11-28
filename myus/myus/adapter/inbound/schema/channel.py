from typing import Annotated
from pydantic import BaseModel, Field


class ChannelIn(BaseModel):
    name: Annotated[str, Field(max_length=100)]
    description: str


class ChannelOwnerOut(BaseModel):
    ulid: str
    nickname: str
    avatar: str


class ChannelOut(BaseModel):
    ulid: str
    owner: ChannelOwnerOut
    avatar: str
    name: str
    description: str
    is_default: bool
    subscriber_count: int


class ChannelCreateOut(BaseModel):
    ulid: str

from datetime import datetime
from pydantic import BaseModel
from .user import AuthorOut


class MessageCreateIn(BaseModel):
    chat_ulid: str
    text: str
    parent_ulid: str


class MessageUpdateIn(BaseModel):
    text: str


class MessageOut(BaseModel):
    ulid: str
    reply_count: int
    text: str
    created: datetime
    updated: datetime
    author: AuthorOut

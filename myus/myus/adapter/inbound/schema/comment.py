from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import CommentType
from .user import AuthorOut


class CommentCreateIn(BaseModel):
    text: str
    type_name: CommentType
    object_ulid: str
    parent_ulid: str


class CommentUpdateIn(BaseModel):
    text: str


class ReplyOut(BaseModel):
    ulid: str
    like_count: int
    text: str
    is_comment_like: bool
    author: AuthorOut
    created_at: datetime
    updated_at: datetime


class CommentOut(BaseModel):
    ulid: str
    like_count: int
    text: str
    is_comment_like: bool
    author: AuthorOut
    replys: list[ReplyOut]
    created_at: datetime
    updated_at: datetime

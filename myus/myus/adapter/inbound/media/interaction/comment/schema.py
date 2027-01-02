from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.media import CommentType
from ....user.schema import AuthorOut


class CommentCreateIn(BaseModel):
    type_name: CommentType
    object_ulid: str
    parent_ulid: str
    text: str


class CommentUpdateIn(BaseModel):
    text: str


class ReplyOut(BaseModel):
    ulid: str
    text: str
    like_count: int
    is_comment_like: bool
    created_at: datetime
    updated_at: datetime
    author: AuthorOut


class CommentOut(BaseModel):
    ulid: str
    text: str
    like_count: int
    is_comment_like: bool
    pinned_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author: AuthorOut
    replys: list[ReplyOut]


class CommentPinOut(BaseModel):
    is_pinned: bool

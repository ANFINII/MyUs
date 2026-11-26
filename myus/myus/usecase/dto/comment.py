from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import CommentType
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class ReplyDTO:
    ulid: str
    like_count: int
    text: str
    is_comment_like: bool
    author: AuthorDTO
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class CommentDTO:
    ulid: str
    like_count: int
    text: str
    is_comment_like: bool
    author: AuthorDTO
    replys: list[ReplyDTO]
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class CommentCreateDTO:
    text: str
    type_name: CommentType
    object_ulid: str
    parent_ulid: str

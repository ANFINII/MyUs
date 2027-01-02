from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import CommentType
from ....user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class ReplyDTO:
    ulid: str
    text: str
    like_count: int
    is_comment_like: bool
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO


@dataclass(frozen=True, slots=True)
class CommentDTO:
    ulid: str
    text: str
    like_count: int
    is_comment_like: bool
    pinned_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO
    replys: list[ReplyDTO]


@dataclass(frozen=True, slots=True)
class CommentCreateDTO:
    type_name: CommentType
    object_ulid: str
    parent_ulid: str
    text: str


@dataclass(frozen=True, slots=True)
class CommentPinDTO:
    is_pinned: bool

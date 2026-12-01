from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class CommentData:
    id: int
    ulid: str
    author_id: int
    type_no: int
    type_name: str
    object_id: int
    parent_id: int | None
    text: str
    like_count: int
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime

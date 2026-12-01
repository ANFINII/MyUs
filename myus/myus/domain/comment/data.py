from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class CommentData:
    id: int
    ulid: str
    author_id: int
    parent_id: int | None
    type_no: int
    type_name: str
    object_id: int
    like_count: int
    text: str
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime

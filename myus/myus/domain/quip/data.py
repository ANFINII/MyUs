from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class QuipData:
    id: int
    ulid: str
    author_id: int
    parent_id: int | None
    text: str
    like_count: int
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime

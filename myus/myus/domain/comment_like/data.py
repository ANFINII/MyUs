from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class CommentLikeData:
    id: int
    user_id: int
    comment_id: int
    created_at: datetime

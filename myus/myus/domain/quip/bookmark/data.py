from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class QuipBookmarkData:
    id: int
    user_id: int
    quip_id: int
    created_at: datetime

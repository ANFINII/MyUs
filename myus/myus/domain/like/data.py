from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.like import LikeObjectType


@dataclass(frozen=True, slots=True)
class LikeData:
    id: int
    user_id: int
    object_type: LikeObjectType
    object_id: int
    created_at: datetime

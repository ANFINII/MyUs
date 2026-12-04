from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class MediaLikeData:
    id: int
    user_id: int
    media_type: MediaType
    object_id: int
    created_at: datetime

from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class SeriesData:
    id: int
    ulid: str
    channel_id: int
    media_ids: list[int]
    media_type: MediaType
    title: str
    created_at: datetime
    updated_at: datetime

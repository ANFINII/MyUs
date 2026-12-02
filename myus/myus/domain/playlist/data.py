from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class PlaylistData:
    id: int
    ulid: str
    author_id: int
    audio_ids: list[int]
    title: str
    description: str
    image: str
    is_published: bool
    created_at: datetime
    updated_at: datetime

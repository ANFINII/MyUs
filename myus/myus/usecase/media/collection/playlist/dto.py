from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.audio.data import AudioData
from ....user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class PlaylistDTO:
    ulid: str
    title: str
    description: str
    image: str
    is_published: bool
    count: int
    updated_at: datetime
    audio_ulids: list[str]


@dataclass(frozen=True, slots=True)
class PlaylistDetailDTO:
    ulid: str
    title: str
    description: str
    image: str
    thumbnail_ulid: str
    is_published: bool
    is_owner: bool
    updated_at: datetime
    author: AuthorDTO
    audios: list[AudioData]


@dataclass(frozen=True, slots=True)
class PlaylistCreateDTO:
    title: str
    is_published: bool
    audio_ulid: str


@dataclass(frozen=True, slots=True)
class PlaylistUpdateDTO:
    title: str
    description: str
    thumbnail_ulid: str
    is_published: bool
    audio_ulids: list[str]

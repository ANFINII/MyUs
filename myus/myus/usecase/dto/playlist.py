from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.audio.data import AudioData
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class PlaylistDTO:
    ulid: str
    title: str
    description: str
    image: str
    is_published: bool
    count: int
    audio_ulids: list[str]
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class PlaylistDetailDTO:
    ulid: str
    title: str
    description: str
    image: str
    thumbnail_ulid: str
    is_published: bool
    is_owner: bool
    author: AuthorDTO
    audios: list[AudioData]
    updated_at: datetime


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

from dataclasses import dataclass
from datetime import datetime
from myus.domain.media.audio.data import AudioData
from ....user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class PlaylistDTO:
    ulid: str
    title: str
    description: str
    thumbnail: str
    count: int
    is_published: bool
    updated_at: datetime
    audio_ulids: list[str]


@dataclass(frozen=True, slots=True)
class PlaylistDetailDTO:
    ulid: str
    thumbnail_ulid: str
    title: str
    description: str
    thumbnail: str
    is_published: bool
    is_owner: bool
    updated_at: datetime
    author: AuthorDTO
    audios: list[AudioData]
    member_audio_ulids: list[str]


@dataclass(frozen=True, slots=True)
class PlaylistCreateDTO:
    audio_ulid: str
    title: str
    is_published: bool


@dataclass(frozen=True, slots=True)
class PlaylistUpdateDTO:
    thumbnail_ulid: str
    title: str
    description: str
    is_published: bool
    audio_ulids: list[str]

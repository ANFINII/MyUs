from datetime import datetime
from pydantic import BaseModel
from .media.output import AudioOut
from .user import AuthorOut


class PlaylistIn(BaseModel):
    title: str
    is_publish: bool
    audio_ulid: str


class PlaylistUpdateIn(BaseModel):
    title: str
    description: str
    thumbnail_ulid: str
    is_publish: bool
    audio_ulids: list[str]


class PlaylistAudioIn(BaseModel):
    audio_ulid: str


class PlaylistOut(BaseModel):
    ulid: str
    title: str
    description: str
    image: str
    is_publish: bool
    count: int
    audio_ulids: list[str]
    updated: datetime


class PlaylistListOut(BaseModel):
    items: list[PlaylistOut]


class PlaylistDetailOut(BaseModel):
    ulid: str
    title: str
    description: str
    image: str
    thumbnail_ulid: str
    is_publish: bool
    is_owner: bool
    updated: datetime
    author: AuthorOut
    audios: list[AudioOut]


class PlaylistCreateOut(BaseModel):
    ulid: str

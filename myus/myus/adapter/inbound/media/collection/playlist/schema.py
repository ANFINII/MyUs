from datetime import datetime
from pydantic import BaseModel
from ...main.audio.schema import AudioOut
from ....user.schema import AuthorOut


class PlaylistCreateIn(BaseModel):
    audio_ulid: str
    title: str
    is_published: bool


class PlaylistUpdateIn(BaseModel):
    thumbnail_ulid: str
    title: str
    description: str
    is_published: bool
    audio_ulids: list[str]


class PlaylistAudioIn(BaseModel):
    audio_ulid: str


class PlaylistOut(BaseModel):
    ulid: str
    title: str
    description: str
    thumbnail: str
    count: int
    is_published: bool
    updated_at: datetime
    audio_ulids: list[str]


class PlaylistListOut(BaseModel):
    items: list[PlaylistOut]


class PlaylistDetailOut(BaseModel):
    ulid: str
    thumbnail_ulid: str
    title: str
    description: str
    thumbnail: str
    is_published: bool
    is_owner: bool
    updated_at: datetime
    author: AuthorOut
    audios: list[AudioOut]


class PlaylistCreateOut(BaseModel):
    ulid: str

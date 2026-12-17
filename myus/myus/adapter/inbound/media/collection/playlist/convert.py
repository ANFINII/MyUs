from myus.usecase.media.collection.playlist.dto import PlaylistDetailDTO, PlaylistDTO
from .schema import PlaylistDetailOut, PlaylistOut
from ...main.audio.convert import convert_audios
from ....user.convert import convert_author


def convert_playlists(objs: list[PlaylistDTO]) -> list[PlaylistOut]:
    data = [
        PlaylistOut(
            ulid=x.ulid,
            title=x.title,
            description=x.description,
            thumbnail=x.thumbnail,
            count=x.count,
            is_published=x.is_published,
            updated_at=x.updated_at,
            audio_ulids=x.audio_ulids,
        ) for x in objs
    ]
    return data


def convert_playlist_detail(obj: PlaylistDetailDTO) -> PlaylistDetailOut:
    data = PlaylistDetailOut(
        ulid=obj.ulid,
        thumbnail_ulid=obj.thumbnail_ulid,
        title=obj.title,
        description=obj.description,
        thumbnail=obj.thumbnail,
        is_published=obj.is_published,
        is_owner=obj.is_owner,
        updated_at=obj.updated_at,
        author=convert_author(obj.author),
        audios=convert_audios(obj.audios, unlocked=frozenset(obj.member_audio_ulids)),
    )
    return data

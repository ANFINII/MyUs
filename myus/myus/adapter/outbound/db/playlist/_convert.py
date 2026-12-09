from django_ulid.models import ulid
from myus.db.models.collection import Playlist
from myus.domain.playlist.data import PlaylistData


def convert_data(obj: Playlist) -> PlaylistData:
    return PlaylistData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        title=obj.title,
        description=obj.description,
        thumbnail=str(obj.thumbnail),
        is_published=obj.is_published,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        audio_ids=[pm.audio_id for pm in obj.playlist_audios.all()],
    )


def marshal_data(data: PlaylistData) -> Playlist:
    return Playlist(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        title=data.title,
        description=data.description,
        thumbnail=data.thumbnail,
        is_published=data.is_published,
    )

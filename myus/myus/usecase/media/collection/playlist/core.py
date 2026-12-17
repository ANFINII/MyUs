from dataclasses import replace
from datetime import datetime
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.playlist.data import PlaylistData
from myus.domain.playlist.interface import FilterOption, PlaylistInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, NotFoundError, Result
from .convert import audio_thumbnail, audio_urls, check_playlist_limit_data, get_audio_data, get_audio_ids_data, get_hidden_audio_ids_data, get_own_playlist_data, get_playlist_data, get_playlists_data, is_visible_audio, keep_hidden_audio_ids, playlist_thumbnail
from .dto import PlaylistCreateDTO, PlaylistDetailDTO, PlaylistDTO, PlaylistUpdateDTO
from ....payment.membership.convert import get_channel_member_data
from ....user.convert import get_author_data
from ....user.core import get_user_data


@Result.shield_exception()
def get_playlists_me(user_id: int) -> Result[list[PlaylistDTO], FatalError]:
    return get_playlists_data(FilterOption(author_id=user_id), user_id)


@Result.shield_exception()
def create_playlist(user_id: int, input: PlaylistCreateDTO) -> Result[str, AccessError]:
    limit_ret = check_playlist_limit_data(user_id)
    if limit_ret.is_err:
        return Result.err(limit_ret.err_value)

    audio_ids: list[int] = []
    if len(input.audio_ulid) > 0:
        audio_ret = get_audio_data(input.audio_ulid, user_id)
        if audio_ret.is_err:
            return Result.err(audio_ret.err_value)

        audio = audio_ret.ok_value
        if audio is None:
            log.warning("not found", audio_ulid=input.audio_ulid)
            return Result.err(NotFoundError("error.createFailed"))

        audio_ids = [audio.id]

    repo = injector.get(PlaylistInterface)
    new_data = PlaylistData(id=0, ulid="", author_id=user_id, title=input.title, description="", thumbnail="", is_published=input.is_published, created_at=datetime.min, updated_at=datetime.min, audio_ids=audio_ids)
    save_ret = repo.bulk_save([new_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_ids = save_ret.ok_value
    objs_ret = repo.bulk_get(new_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    assert len(objs) == 1, "作成に失敗しました"
    return Result.ok(objs[0].ulid)


@Result.shield_exception()
def get_playlist(user_id: int | None, ulid: str) -> Result[PlaylistDetailDTO, FindError]:
    obj_ret = get_playlist_data(ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    is_owner = obj is not None and obj.author_id == user_id
    if obj is None or (not is_owner and not obj.is_published):
        log.info("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.playlistNotFound"))

    author_ret = get_author_data(obj.author_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value

    audio_repo = injector.get(AudioInterface)
    audios_ret = audio_repo.bulk_get(obj.audio_ids)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    all_audios = audios_ret.ok_value
    audios = [m for m in all_audios if is_visible_audio(m, user_id)]
    thumbnail_ulids = [m.ulid for m in audios if obj.thumbnail and audio_thumbnail(m) == obj.thumbnail]
    member_by_channel: dict[int, bool] = {}
    for m in audios:
        if m.is_limited and m.channel.id not in member_by_channel:
            member_ret = get_channel_member_data(m.channel, user_id)
            if member_ret.is_err:
                return Result.err(member_ret.err_value)

            member_by_channel[m.channel.id] = member_ret.ok_value

    member_audio_ulids = [m.ulid for m in audios if m.is_limited and member_by_channel[m.channel.id]]
    return Result.ok(PlaylistDetailDTO(
        ulid=obj.ulid,
        thumbnail_ulid=thumbnail_ulids[0] if len(thumbnail_ulids) > 0 else "",
        title=obj.title,
        description=obj.description,
        thumbnail=playlist_thumbnail(audios, obj.thumbnail),
        is_published=obj.is_published,
        is_owner=is_owner,
        updated_at=obj.updated_at,
        author=author,
        audios=audio_urls(audios),
        member_audio_ulids=member_audio_ulids,
    ))


@Result.shield_exception()
def update_playlist(user_id: int, ulid: str, input: PlaylistUpdateDTO) -> Result[None, AccessError]:
    obj_ret = get_own_playlist_data(user_id, ulid, "error.saveFailed")
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    audio_ids_ret = get_audio_ids_data(input.audio_ulids, user_id)
    if audio_ids_ret.is_err:
        return Result.err(audio_ids_ret.err_value)

    obj = obj_ret.ok_value
    hidden_ids_ret = get_hidden_audio_ids_data(obj.audio_ids, user_id)
    if hidden_ids_ret.is_err:
        return Result.err(hidden_ids_ret.err_value)

    thumbnail_audio_ret = get_audio_data(input.thumbnail_ulid, user_id) if input.thumbnail_ulid else Result.ok(None)
    if thumbnail_audio_ret.is_err:
        return Result.err(thumbnail_audio_ret.err_value)

    audio_ids = audio_ids_ret.ok_value
    hidden_ids = hidden_ids_ret.ok_value
    thumbnail_audio = thumbnail_audio_ret.ok_value
    new_audio_ids = keep_hidden_audio_ids(obj.audio_ids, audio_ids, hidden_ids)
    thumbnail = audio_thumbnail(thumbnail_audio) if thumbnail_audio is not None and thumbnail_audio.id in audio_ids else ""
    repo = injector.get(PlaylistInterface)
    new_playlist = replace(obj, title=input.title, description=input.description, thumbnail=thumbnail, is_published=input.is_published, audio_ids=new_audio_ids)
    save_ret = repo.bulk_save([new_playlist])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_playlist(user_id: int, ulid: str) -> Result[None, AccessError]:
    obj_ret = get_own_playlist_data(user_id, ulid, "error.deleteFailed")
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    repo = injector.get(PlaylistInterface)
    delete_ret = repo.bulk_delete([obj.id])
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def add_playlist_audio(user_id: int, ulid: str, audio_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_own_playlist_data(user_id, ulid, "error.saveFailed")
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    audio_ret = get_audio_data(audio_ulid, user_id)
    if audio_ret.is_err:
        return Result.err(audio_ret.err_value)

    audio = audio_ret.ok_value
    if audio is None:
        log.warning("not found", audio_ulid=audio_ulid)
        return Result.err(NotFoundError("error.saveFailed"))

    obj = obj_ret.ok_value
    if audio.id in obj.audio_ids:
        return Result.ok(None)

    repo = injector.get(PlaylistInterface)
    save_ret = repo.bulk_save([replace(obj, audio_ids=[*obj.audio_ids, audio.id])])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def remove_playlist_audio(user_id: int, ulid: str, audio_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_own_playlist_data(user_id, ulid, "error.deleteFailed")
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    audio_ret = get_audio_data(audio_ulid, user_id)
    if audio_ret.is_err:
        return Result.err(audio_ret.err_value)

    audio = audio_ret.ok_value
    if audio is None:
        log.warning("not found", audio_ulid=audio_ulid)
        return Result.err(NotFoundError("error.deleteFailed"))

    obj = obj_ret.ok_value
    if audio.id not in obj.audio_ids:
        return Result.ok(None)

    repo = injector.get(PlaylistInterface)
    save_ret = repo.bulk_save([replace(obj, audio_ids=[audio_id for audio_id in obj.audio_ids if audio_id != audio.id])])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_playlists(user_ulid: str) -> Result[list[PlaylistDTO], FindError]:
    user_ret = get_user_data(ulid=user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.info("not found", user_ulid=user_ulid)
        return Result.err(NotFoundError("error.userNotFound"))

    objs_ret = get_playlists_data(FilterOption(author_id=user.user.id, is_published=True), None)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)

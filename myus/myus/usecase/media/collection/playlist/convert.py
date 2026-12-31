from dataclasses import replace
from django.utils import timezone
from myus.domain.media.audio.data import AudioData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.playlist.data import PlaylistData
from myus.domain.playlist.interface import FilterOption, PageOption, PlaylistInterface, SortOption
from myus.domain.user.ban import is_ban_hidden
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, NotFoundError, Result
from myus.utils.functions.common import create_url
from myus.utils.functions.file import create_thumbnail_url
from .dto import PlaylistDTO
from ....payment.subscription.convert import get_plan_data


def is_visible_audio(audio: AudioData, user_id: int | None) -> bool:
    now = timezone.now()
    is_public = audio.is_published and audio.published_at <= now and audio.channel.archived_at is None and not is_ban_hidden(audio.channel.owner.banned_at, now)
    return is_public or audio.channel.owner.id == user_id


def audio_thumbnail(audio: AudioData) -> str:
    return audio.thumbnail or audio.channel.avatar


def playlist_thumbnail(audios: list[AudioData], thumbnail: str) -> str:
    if thumbnail:
        return create_thumbnail_url(thumbnail)
    return create_thumbnail_url(audio_thumbnail(audios[0])) if len(audios) > 0 else ""


@Result.shield_exception()
def get_playlist_data(ulid: str) -> Result[PlaylistData | None, FatalError]:
    repo = injector.get(PlaylistInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def check_playlist_limit_data(user_id: int) -> Result[None, AccessError]:
    plan_ret = get_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    if plan is None:
        log.warning("plan not found", user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    if plan.max_playlist is None:
        return Result.ok(None)

    repo = injector.get(PlaylistInterface)
    ids_ret = repo.get_ids(FilterOption(author_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) >= plan.max_playlist:
        log.info("playlist limit", user_id=user_id, count=len(ids))
        return Result.err(ForbiddenError("error.playlistLimit"))

    return Result.ok(None)


@Result.shield_exception()
def save_new_playlist_data(new_data: PlaylistData) -> Result[list[int], AccessError]:
    limit_ret = check_playlist_limit_data(new_data.author_id)
    if limit_ret.is_err:
        return Result.err(limit_ret.err_value)

    repo = injector.get(PlaylistInterface)
    save_ret = repo.bulk_save([new_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_ids = save_ret.ok_value
    return Result.ok(new_ids)


@Result.shield_exception()
def get_own_playlist_data(user_id: int, ulid: str, error: str) -> Result[PlaylistData, AccessError]:
    obj_ret = get_playlist_data(ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        log.warning("not found", ulid=ulid)
        return Result.err(NotFoundError(error))

    if obj.author_id != user_id:
        log.warning("author mismatch", ulid=ulid, user_id=user_id)
        return Result.err(ForbiddenError(error))

    return Result.ok(obj)


@Result.shield_exception()
def get_playlists_data(filter: FilterOption, user_id: int | None) -> Result[list[PlaylistDTO], FatalError]:
    repo = injector.get(PlaylistInterface)
    ids_ret = repo.get_ids(filter, SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    audio_repo = injector.get(AudioInterface)
    audios_ret = audio_repo.bulk_get(list({audio_id for p in objs for audio_id in p.audio_ids}))
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    all_audios = audios_ret.ok_value
    audio_map = {m.id: m for m in all_audios if is_visible_audio(m, user_id)}
    data: list[PlaylistDTO] = []
    for p in objs:
        audios = [audio_map[audio_id] for audio_id in p.audio_ids if audio_id in audio_map]
        thumbnail = playlist_thumbnail(audios, p.thumbnail)
        data.append(PlaylistDTO(ulid=p.ulid, title=p.title, description=p.description, thumbnail=thumbnail, count=len(audios), is_published=p.is_published, updated_at=p.updated_at, audio_ulids=[m.ulid for m in audios]))

    return Result.ok(data)


@Result.shield_exception()
def get_audio_data(audio_ulid: str, user_id: int) -> Result[AudioData | None, FatalError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(MediaFilterOption(ulid=audio_ulid), MediaSortOption(), MediaPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    audios_ret = repo.bulk_get(ids)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    all_audios = audios_ret.ok_value
    audios = [m for m in all_audios if is_visible_audio(m, user_id)]
    return Result.ok(audios[0] if len(audios) > 0 else None)


@Result.shield_exception()
def get_audio_ids_data(audio_ulids: list[str], user_id: int) -> Result[list[int], FatalError]:
    if len(audio_ulids) == 0:
        return Result.ok([])

    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(MediaFilterOption(ulids=audio_ulids), MediaSortOption(), MediaPageOption(limit=0))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    audios_ret = repo.bulk_get(ids)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    all_audios = audios_ret.ok_value
    ulid_map = {m.ulid: m.id for m in all_audios if is_visible_audio(m, user_id)}
    return Result.ok(list(dict.fromkeys(ulid_map[u] for u in audio_ulids if u in ulid_map)))


@Result.shield_exception()
def get_hidden_audio_ids_data(audio_ids: list[int], user_id: int) -> Result[set[int], FatalError]:
    repo = injector.get(AudioInterface)
    audios_ret = repo.bulk_get(audio_ids)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    audios = audios_ret.ok_value
    return Result.ok({m.id for m in audios if not is_visible_audio(m, user_id)})


def keep_hidden_audio_ids(old_ids: list[int], new_ids: list[int], hidden_ids: set[int]) -> list[int]:
    ret = list(new_ids)
    for i, audio_id in enumerate(old_ids):
        if audio_id in hidden_ids:
            ret.insert(min(i, len(ret)), audio_id)
    return ret


def audio_urls(audios: list[AudioData]) -> list[AudioData]:
    return [replace(m, thumbnail=create_thumbnail_url(m.thumbnail), audio=create_url(m.audio)) for m in audios]

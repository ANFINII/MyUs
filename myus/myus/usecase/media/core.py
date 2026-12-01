from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsSource
from myus.utils.enum.media import MediaSort, MediaType
from myus.utils.functions.map import prefecture_region
from myus.utils.functions.transaction import atomic_result
from .audio.core import get_audios
from .blog.core import get_blogs
from .chat.core import get_chats
from .comic.core import get_comics
from .common import get_media_repository, save_view_count_data
from .dto import HomeDTO
from .picture.core import get_pictures
from .video.core import get_videos
from ..analytics._convert import save_watch_data
from ..user.core import get_user_data


@Result.shield_exception()
def get_home(limit: int, search: str, sort: MediaSort) -> Result[HomeDTO, FatalError]:
    videos_ret = get_videos(search, sort=sort, limit=limit)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(search, sort=sort, limit=limit)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(search, sort=sort, limit=limit)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(search, sort=sort, limit=limit)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(search, sort=sort, limit=limit)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(search, sort=sort, limit=limit)
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    videos, _ = videos_ret.ok_value
    audios, _ = audios_ret.ok_value
    blogs, _ = blogs_ret.ok_value
    comics, _ = comics_ret.ok_value
    pictures, _ = pictures_ret.ok_value
    chats, _ = chats_ret.ok_value
    return Result.ok(HomeDTO(videos=videos, audios=audios, blogs=blogs, comics=comics, pictures=pictures, chats=chats))


@Result.shield_exception()
def increment_media_view(user_id: int | None, media_type: MediaType, ulid: str, source: AnalyticsSource, ip_address: str) -> Result[int, FindError]:
    region = None
    if user_id is not None:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is not None:
            region = prefecture_region(user.profile.country, user.profile.prefecture)

    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    view_ret = atomic_result(lambda: save_view_count_data(media_type, obj.id, obj.view_count, obj.channel.owner.id, ip_address, obj.category.ulid, region, source))
    if view_ret.is_err:
        return Result.err(view_ret.err_value)

    view_count = view_ret.ok_value
    return Result.ok(view_count)


@Result.shield_exception()
def increment_media_watch(media_type: MediaType, ulid: str, seconds: int, positions: list[int]) -> Result[None, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    obj = objs[0]
    save_ret = atomic_result(lambda: save_watch_data(obj.channel.owner.id, AnalyticsObjectType(media_type.value), obj.id, seconds, positions))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)

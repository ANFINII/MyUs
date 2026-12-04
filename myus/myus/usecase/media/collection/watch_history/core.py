from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.domain.watch_history.interface import FilterOption, PageOption, SortOption, WatchHistoryInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from ...dto import HomeDTO
from ...main.audio.core import get_audios
from ...main.blog.core import get_blogs
from ...main.chat.core import get_chats
from ...main.comic.core import get_comics
from ...main.picture.core import get_pictures
from ...main.video.core import get_videos


@Result.shield_exception()
def get_watch_history(user_id: int) -> Result[HomeDTO, FatalError]:
    repo = injector.get(WatchHistoryInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id), SortOption(), PageOption(limit=MEDIA_PAGE_SIZE))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    media_ids = {media_type: [o.object_id for o in objs if o.media_type == media_type] for media_type in MediaType}
    videos_ret = get_videos(media_ids=media_ids[MediaType.VIDEO], limit=0)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(media_ids=media_ids[MediaType.AUDIO], limit=0)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(media_ids=media_ids[MediaType.BLOG], limit=0)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(media_ids=media_ids[MediaType.COMIC], limit=0)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(media_ids=media_ids[MediaType.PICTURE], limit=0)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(media_ids=media_ids[MediaType.CHAT], limit=0)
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
def delete_watch_history(user_id: int) -> Result[None, FatalError]:
    repo = injector.get(WatchHistoryInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

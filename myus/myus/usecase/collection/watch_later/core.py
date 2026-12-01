from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.watch_later.data import WatchLaterData
from myus.domain.watch_later.interface import FilterOption, PageOption, SortOption, WatchLaterInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from ...media.video.core import get_videos


@Result.shield_exception()
def get_watch_later_videos(user_id: int) -> Result[list[VideoData], FatalError]:
    repo = injector.get(WatchLaterInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok([])

    watch_laters_ret = repo.bulk_get(ids)
    if watch_laters_ret.is_err:
        return Result.err(watch_laters_ret.err_value)

    watch_laters = watch_laters_ret.ok_value
    video_ids = [w.video_id for w in watch_laters]
    videos_ret = get_videos("", media_ids=video_ids, limit=0)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    videos, _ = videos_ret.ok_value
    return Result.ok(videos)


@Result.shield_exception()
def upsert_watch_later(user_id: int, video_ulid: str, is_watch_later: bool) -> Result[bool, FindError]:
    repo = injector.get(WatchLaterInterface)
    video_repo = injector.get(VideoInterface)
    video_ids_ret = video_repo.get_ids(MediaFilterOption(ulid=video_ulid, is_published=True), MediaSortOption(), MediaPageOption(limit=1))
    if video_ids_ret.is_err:
        return Result.err(video_ids_ret.err_value)

    video_ids = video_ids_ret.ok_value
    if len(video_ids) == 0:
        log.warning("not found", ulid=video_ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    video_id = video_ids[0]
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, video_id=video_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if is_watch_later and len(ids) == 0:
        save_ret = repo.bulk_save([WatchLaterData(id=0, user_id=user_id, video_id=video_id)])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

    if not is_watch_later and len(ids) > 0:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    return Result.ok(is_watch_later)

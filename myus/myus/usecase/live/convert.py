from dataclasses import replace
from django.utils import timezone
from myus.domain.live.data import LiveData
from myus.domain.live.interface import LiveInterface
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.domain.live.usage.data import LiveUsageData
from myus.domain.live.usage.interface import FilterOption as UsageFilterOption, LiveUsageInterface, PageOption as UsagePageOption, SortOption as UsageSortOption
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.live.data import VideoLiveData
from myus.domain.media.video.live.interface import FilterOption as VideoLiveFilterOption, PageOption as VideoLivePageOption, SortOption as VideoLiveSortOption, VideoLiveInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from ..media.main.video.convert import create_video_data


@Result.shield_exception()
def create_video_live_data(video: VideoData, live: LiveData) -> Result[int, FatalError]:
    video_ret = create_video_data(video)
    if video_ret.is_err:
        return Result.err(video_ret.err_value)

    video_id = video_ret.ok_value
    live_repo = injector.get(LiveInterface)
    live_ids_ret = live_repo.bulk_save([live])
    if live_ids_ret.is_err:
        return Result.err(live_ids_ret.err_value)

    live_ids = live_ids_ret.ok_value
    repo = injector.get(VideoLiveInterface)
    save_ret = repo.bulk_save([VideoLiveData(id=0, video_id=video_id, live_id=live_ids[0])])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(video_id)


@Result.shield_exception()
def get_video_live_data(filter: VideoLiveFilterOption) -> Result[list[VideoLiveData], FatalError]:
    repo = injector.get(VideoLiveInterface)
    ids_ret = repo.get_ids(filter, VideoLiveSortOption(), VideoLivePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return repo.bulk_get(ids)


@Result.shield_exception()
def get_live_data(video_id: int) -> Result[LiveData, FindError]:
    links_ret = get_video_live_data(VideoLiveFilterOption(video_ids=[video_id]))
    if links_ret.is_err:
        return Result.err(links_ret.err_value)

    links = links_ret.ok_value
    if len(links) == 0:
        log.info("not found", video_id=video_id)
        return Result.err(NotFoundError("error.mediaNotFound"))

    repo = injector.get(LiveInterface)
    objs_ret = repo.bulk_get([links[0].live_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_live_usage_data(user_id: int) -> Result[LiveUsageData, FatalError]:
    month_on = timezone.localdate().replace(day=1)
    repo = injector.get(LiveUsageInterface)
    ids_ret = repo.get_ids(UsageFilterOption(user_id=user_id, month_on=month_on), UsageSortOption(), UsagePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(LiveUsageData(id=0, user_id=user_id, month_on=month_on, broadcast_seconds=0, viewer_seconds=0))

    return Result.ok(objs[0])


@Result.shield_exception()
def delete_live_channel_data(channel_arn: str) -> Result[None, FatalError]:
    provider = injector.get(LiveProviderInterface)
    stop_ret = provider.stop_stream(channel_arn)
    if stop_ret.is_err:
        return Result.err(stop_ret.err_value)

    return provider.delete_channel(channel_arn)

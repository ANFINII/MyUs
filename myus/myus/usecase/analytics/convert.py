from dataclasses import replace
from django.utils import timezone
from django.utils.timezone import localdate
from myus.domain.analytics.data import AnalyticsCountData
from myus.domain.analytics.interface import AnalyticsCountInterface
from myus.domain.channel_viewer.data import ChannelViewerData
from myus.domain.channel_viewer.interface import ChannelViewerInterface, FilterOption as ChannelViewerFilterOption, PageOption as ChannelViewerPageOption, SortOption as ChannelViewerSortOption
from myus.domain.watch_history.data import WatchHistoryData
from myus.domain.watch_history.interface import FilterOption, PageOption, SortOption, WatchHistoryInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from myus.utils.enum.media import MediaType


@Result.shield_exception()
def save_analytics_count_data(owner_id: int, object_type: AnalyticsObjectType, object_id: int, metric: AnalyticsMetric, source: AnalyticsSource | None = None, position: int = 0, count: int = 1) -> Result[None, FatalError]:
    repo = injector.get(AnalyticsCountInterface)
    save_ret = repo.save_count(AnalyticsCountData(id=0, owner_id=owner_id, object_type=object_type, object_id=object_id, metric=metric, source=source, position=position, count=count, counted_on=localdate()))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_watch_data(owner_id: int, object_type: AnalyticsObjectType, object_id: int, seconds: int, positions: list[int]) -> Result[None, FatalError]:
    if seconds > 0:
        watch_ret = save_analytics_count_data(owner_id, object_type, object_id, AnalyticsMetric.WATCH, count=seconds)
        if watch_ret.is_err:
            return Result.err(watch_ret.err_value)

    for position in sorted(set(positions)):
        retention_ret = save_analytics_count_data(owner_id, object_type, object_id, AnalyticsMetric.RETENTION, position=position)
        if retention_ret.is_err:
            return Result.err(retention_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_watch_history_data(user_id: int, media_type: MediaType, object_id: int, seconds: int) -> Result[None, FatalError]:
    repo = injector.get(WatchHistoryInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, media_type=media_type, object_id=object_id), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    now = timezone.now()
    if len(objs) == 0:
        obj = WatchHistoryData(id=0, user_id=user_id, media_type=media_type, object_id=object_id, seconds=seconds, watched_at=now)
    else:
        obj = replace(objs[0], seconds=objs[0].seconds + seconds, watched_at=now)

    save_ret = repo.bulk_save([obj])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_channel_viewer_data(owner_id: int, channel_id: int, user_id: int) -> Result[None, FatalError]:
    repo = injector.get(ChannelViewerInterface)
    ids_ret = repo.get_ids(ChannelViewerFilterOption(user_id=user_id, channel_id=channel_id), ChannelViewerSortOption(), ChannelViewerPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    today = localdate()
    if len(objs) == 0:
        obj = ChannelViewerData(id=0, user_id=user_id, channel_id=channel_id, last_viewed_on=today)
        metric = AnalyticsMetric.NEW_VIEWER
    elif objs[0].last_viewed_on < today:
        obj = replace(objs[0], last_viewed_on=today)
        metric = AnalyticsMetric.RETURNING_VIEWER
    else:
        return Result.ok(None)

    save_ret = repo.bulk_save([obj])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    count_ret = save_analytics_count_data(owner_id, AnalyticsObjectType.CHANNEL, channel_id, metric)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    return Result.ok(None)

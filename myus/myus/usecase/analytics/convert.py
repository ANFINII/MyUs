from dataclasses import replace
from datetime import date, datetime, timedelta
from django.utils import timezone
from django.utils.timezone import localdate
from myus.domain.analytics.daily.data import AnalyticsDailyData
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface
from myus.domain.analytics.data import AnalyticsData
from myus.domain.analytics.interface import AnalyticsInterface, FilterOption as AnalyticsFilterOption, PageOption as AnalyticsPageOption, SortOption as AnalyticsSortOption
from myus.domain.analytics.validation import validate_analytics_range
from myus.domain.analytics.viewer.data import AnalyticsViewerData
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface, FilterOption as ViewerFilterOption, PageOption as ViewerPageOption, SortOption as ViewerSortOption
from myus.domain.channel.data import ChannelData
from myus.domain.media.audio.data import AudioData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.picture.data import PictureData
from myus.domain.media.video.data import VideoData
from myus.domain.watch_history.data import WatchHistoryData
from myus.domain.user.interface import UserInterface
from myus.domain.watch_history.interface import FilterOption, PageOption, SortOption, WatchHistoryInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result, ValidationError
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsPeriod, AnalyticsSource
from myus.utils.enum.media import MediaType


type MediaData = VideoData | AudioData | BlogData | ComicData | PictureData | ChatData


def media_analytics_data(media_type: MediaType, media: MediaData) -> AnalyticsData:
    return AnalyticsData(
        id=0,
        owner_id=media.channel.owner.id,
        channel_id=media.channel.id,
        category_id=media.category.id,
        object_type=AnalyticsObjectType(media_type.value),
        object_id=media.id,
        published_at=media.published_at,
        deleted_at=None,
    )


def convert_analytics_range(period: AnalyticsPeriod, counted_from: date | None, counted_to: date | None) -> Result[tuple[date, date], ValidationError]:
    today = localdate()
    if counted_from is None and counted_to is None:
        return Result.ok((today - timedelta(days=period.value - 1), today))

    validate_ret = validate_analytics_range(counted_from, counted_to, today)
    if validate_ret.is_err:
        return Result.err(validate_ret.err_value)

    assert counted_from is not None and counted_to is not None
    return Result.ok((counted_from, counted_to))


def channel_analytics_data(channel: ChannelData) -> AnalyticsData:
    return AnalyticsData(id=0, owner_id=channel.owner.id, channel_id=channel.id, category_id=None, object_type=AnalyticsObjectType.CHANNEL, object_id=channel.id, published_at=channel.created_at, deleted_at=None)


@Result.shield_exception()
def user_analytics_data(user_id: int) -> Result[AnalyticsData, FatalError]:
    repo = injector.get(UserInterface)
    objs_ret = repo.bulk_get([user_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    assert len(objs) > 0, "error.userNotFound"

    return Result.ok(AnalyticsData(id=0, owner_id=user_id, channel_id=None, category_id=None, object_type=AnalyticsObjectType.USER, object_id=user_id, published_at=objs[0].user.joined_at, deleted_at=None))


@Result.shield_exception()
def save_analytics_ids_data(objs: list[AnalyticsData]) -> Result[list[int], FatalError]:
    repo = injector.get(AnalyticsInterface)
    ids_by_key: dict[tuple[AnalyticsObjectType, int], int] = {}
    for object_type in {o.object_type for o in objs}:
        object_ids = [o.object_id for o in objs if o.object_type == object_type]
        ids_ret = repo.get_ids(AnalyticsFilterOption(object_type=object_type, object_ids=object_ids), AnalyticsSortOption(), AnalyticsPageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        exists_ret = repo.bulk_get(ids)
        if exists_ret.is_err:
            return Result.err(exists_ret.err_value)

        for exist in exists_ret.ok_value:
            ids_by_key[(exist.object_type, exist.object_id)] = exist.id

    new_objs = [o for o in objs if (o.object_type, o.object_id) not in ids_by_key]
    if len(new_objs) > 0:
        new_ids_ret = repo.bulk_save(new_objs)
        if new_ids_ret.is_err:
            return Result.err(new_ids_ret.err_value)

        for new_obj, new_id in zip(new_objs, new_ids_ret.ok_value):
            ids_by_key[(new_obj.object_type, new_obj.object_id)] = new_id

    return Result.ok([ids_by_key[(o.object_type, o.object_id)] for o in objs])


@Result.shield_exception()
def save_analytics_data(object_type: AnalyticsObjectType, object_id: int, category_id: int, published_at: datetime) -> Result[None, FatalError]:
    repo = injector.get(AnalyticsInterface)
    ids_ret = repo.get_ids(AnalyticsFilterOption(object_type=object_type, object_ids=[object_id]), AnalyticsSortOption(), AnalyticsPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(None)

    save_ret = repo.bulk_save([replace(objs[0], category_id=category_id, published_at=published_at)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_analytics_data(object_type: AnalyticsObjectType, object_ids: list[int]) -> Result[None, FatalError]:
    repo = injector.get(AnalyticsInterface)
    ids_ret = repo.get_ids(AnalyticsFilterOption(object_type=object_type, object_ids=object_ids), AnalyticsSortOption(), AnalyticsPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    now = timezone.now()
    save_ret = repo.bulk_save([replace(o, deleted_at=now) for o in objs])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_analytics_daily_data(analytics: AnalyticsData, metric: AnalyticsMetric, source: AnalyticsSource | None = None, position: int = 0, count: int = 1) -> Result[None, FatalError]:
    ids_ret = save_analytics_ids_data([analytics])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    repo = injector.get(AnalyticsDailyInterface)
    save_ret = repo.save(AnalyticsDailyData(id=0, analytics_id=ids[0], metric=metric, source=source, position=position, count=count, counted_on=localdate()))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_watch_data(analytics: AnalyticsData, seconds: int, positions: list[int]) -> Result[None, FatalError]:
    if seconds > 0:
        watch_ret = save_analytics_daily_data(analytics, AnalyticsMetric.WATCH, count=seconds)
        if watch_ret.is_err:
            return Result.err(watch_ret.err_value)

    for position in sorted(set(positions)):
        retention_ret = save_analytics_daily_data(analytics, AnalyticsMetric.RETENTION, position=position)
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
def save_analytics_viewer_data(analytics: AnalyticsData, user_id: int) -> Result[None, FatalError]:
    analytics_ret = save_analytics_ids_data([analytics])
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    analytics_ids = analytics_ret.ok_value
    repo = injector.get(AnalyticsViewerInterface)
    today = localdate()
    ids_ret = repo.get_ids(ViewerFilterOption(analytics_id=analytics_ids[0], user_id=user_id, viewed_on=today), ViewerSortOption(), ViewerPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        return Result.ok(None)

    save_ret = repo.bulk_save([AnalyticsViewerData(id=0, analytics_id=analytics_ids[0], user_id=user_id, viewed_on=today)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)

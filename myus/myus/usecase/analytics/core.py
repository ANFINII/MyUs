from datetime import date, timedelta
from django.utils.timezone import localdate
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface, FilterOption as DailyFilterOption, PageOption as DailyPageOption, SortOption as DailySortOption
from myus.domain.analytics.data import AnalyticsData
from myus.domain.analytics.interface import ANALYTICS_COMPARE_DAYS, ANALYTICS_COMPARE_LIMIT, RETENTION_POSITIONS, VIEW_HOURS, AnalyticsInterface, FilterOption, PageOption, SortOption, SortType
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface, FilterOption as ViewerFilterOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, WriteError
from myus.utils.enum.analytics import AnalyticsCompareMetric, AnalyticsObjectType, AnalyticsMetric, AnalyticsPeriod, AnalyticsSource
from myus.utils.enum.media import MediaType
from myus.utils.functions.file import create_thumbnail_url
from myus.utils.functions.map import analytics_compare_metrics
from myus.utils.functions.transaction import atomic_result
from .common import check_analytics_plan_data, convert_analytics_dailys, convert_analytics_sources, get_analytics_media_map_data, get_analytics_works_data, get_analytics_viewer_layer_data, get_analytics_viewer_age_data, get_analytics_sales_data, get_analytics_posts_data, get_analytics_earning_data, save_impression_data
from .convert import convert_analytics_range, media_analytics_data, save_watch_data, save_watch_history_data
from .dto import AnalyticsCompareWorkDTO, AnalyticsDTO, AnalyticsMediaDTO
from ..media.common import get_media_repository
from ..payment.seller.convert import get_payment_seller_data
from ..user.core import get_user_data


@Result.shield_exception()
def get_analytics(user_id: int, period: AnalyticsPeriod, media_type: MediaType | None, counted_from: date | None, counted_to: date | None) -> Result[AnalyticsDTO, WriteError]:
    plan_ret = check_analytics_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    range_ret = convert_analytics_range(period, counted_from, counted_to)
    if range_ret.is_err:
        return Result.err(range_ret.err_value)

    counted_from, counted_to = range_ret.ok_value
    days = (counted_to - counted_from).days + 1
    previous_from = counted_from - timedelta(days=days)
    media_types = [media_type] if media_type is not None else list(MediaType)
    object_types = [AnalyticsObjectType(t.value) for t in media_types]
    social_types = [AnalyticsObjectType.CHANNEL, AnalyticsObjectType.USER]
    social_metrics = [AnalyticsMetric.SUBSCRIBE, AnalyticsMetric.UNSUBSCRIBE, AnalyticsMetric.FOLLOW, AnalyticsMetric.UNFOLLOW]
    daily_repo = injector.get(AnalyticsDailyInterface)
    viewer_repo = injector.get(AnalyticsViewerInterface)
    media_ret = daily_repo.sum_by_day(DailyFilterOption(owner_id=user_id, object_types=object_types, counted_from=previous_from, counted_to=counted_to))
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    social_ret = daily_repo.sum_by_day(DailyFilterOption(owner_id=user_id, object_types=social_types, metrics=social_metrics, counted_from=previous_from, counted_to=counted_to))
    if social_ret.is_err:
        return Result.err(social_ret.err_value)

    userpage_ret = daily_repo.sum_by_day(DailyFilterOption(owner_id=user_id, object_types=[AnalyticsObjectType.USER], metrics=[AnalyticsMetric.VIEW], counted_from=previous_from, counted_to=counted_to))
    if userpage_ret.is_err:
        return Result.err(userpage_ret.err_value)

    viewer_layer_ret = get_analytics_viewer_layer_data(user_id, counted_from, counted_to)
    if viewer_layer_ret.is_err:
        return Result.err(viewer_layer_ret.err_value)

    previous_layer_ret = get_analytics_viewer_layer_data(user_id, previous_from, counted_from - timedelta(days=1))
    if previous_layer_ret.is_err:
        return Result.err(previous_layer_ret.err_value)

    viewer_age_ret = get_analytics_viewer_age_data(user_id, counted_from, counted_to)
    if viewer_age_ret.is_err:
        return Result.err(viewer_age_ret.err_value)

    previous_age_ret = get_analytics_viewer_age_data(user_id, previous_from, counted_from - timedelta(days=1))
    if previous_age_ret.is_err:
        return Result.err(previous_age_ret.err_value)

    viewer_ret = viewer_repo.sum_by_day(ViewerFilterOption(owner_id=user_id, object_type=AnalyticsObjectType.CHANNEL, viewed_from=previous_from, viewed_to=counted_to))
    if viewer_ret.is_err:
        return Result.err(viewer_ret.err_value)

    sources_ret = daily_repo.sum_by_source_day(DailyFilterOption(owner_id=user_id, object_types=object_types, metrics=[AnalyticsMetric.VIEW], counted_from=counted_from, counted_to=counted_to))
    if sources_ret.is_err:
        return Result.err(sources_ret.err_value)

    hours_ret = daily_repo.sum_by_position(DailyFilterOption(owner_id=user_id, object_types=object_types, metrics=[AnalyticsMetric.VIEW_HOUR], counted_from=counted_from, counted_to=counted_to))
    if hours_ret.is_err:
        return Result.err(hours_ret.err_value)

    view_hours = [0] * VIEW_HOURS
    for position_total in hours_ret.ok_value:
        view_hours[position_total.position] += position_total.count

    media_totals = media_ret.ok_value
    viewer_totals = viewer_ret.ok_value
    social_totals = social_ret.ok_value
    userpage_totals = userpage_ret.ok_value
    source_totals = sources_ret.ok_value
    series = [convert_analytics_dailys(media_totals + viewer_totals + social_totals, metric, counted_from, days) for metric in AnalyticsMetric]
    userpage = convert_analytics_dailys(userpage_totals, AnalyticsMetric.VIEW, counted_from, days)
    sources = convert_analytics_sources(source_totals, counted_from, days)
    works_ret = get_analytics_works_data(user_id, media_types, counted_from, counted_to)
    if works_ret.is_err:
        return Result.err(works_ret.err_value)

    works = works_ret.ok_value
    posts_ret = get_analytics_posts_data(user_id, media_types, counted_from, counted_to)
    if posts_ret.is_err:
        return Result.err(posts_ret.err_value)

    posts = posts_ret.ok_value
    seller_ret = get_payment_seller_data(user_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None:
        return Result.ok(AnalyticsDTO(counted_from=counted_from, counted_to=counted_to, userpage=userpage, series=series, viewer_layer=viewer_layer_ret.ok_value, previous_viewer_layer=previous_layer_ret.ok_value, viewer_age=viewer_age_ret.ok_value, previous_viewer_age=previous_age_ret.ok_value, view_hours=view_hours, sources=sources, works=works, sales=[], posts=posts, earning=None))

    sales_ret = get_analytics_sales_data(user_id, media_types, counted_from, counted_to)
    if sales_ret.is_err:
        return Result.err(sales_ret.err_value)

    earning_ret = get_analytics_earning_data(user_id, previous_from, counted_from, counted_to)
    if earning_ret.is_err:
        return Result.err(earning_ret.err_value)

    earning = earning_ret.ok_value
    return Result.ok(AnalyticsDTO(counted_from=counted_from, counted_to=counted_to, userpage=userpage, series=series, viewer_layer=viewer_layer_ret.ok_value, previous_viewer_layer=previous_layer_ret.ok_value, viewer_age=viewer_age_ret.ok_value, previous_viewer_age=previous_age_ret.ok_value, view_hours=view_hours, sources=sources, works=works, sales=sales_ret.ok_value, posts=posts, earning=earning))


@Result.shield_exception()
def get_media_analytics(user_id: int, media_type: MediaType, ulid: str, period: AnalyticsPeriod) -> Result[AnalyticsMediaDTO, AccessError]:
    plan_ret = check_analytics_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    media_repo = get_media_repository(media_type)
    ids_ret = media_repo.get_ids(MediaFilterOption(ulid=ulid), MediaSortOption(), MediaPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    medias_ret = media_repo.bulk_get(ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if len(medias) == 0:
        log.info("not found", media_type=media_type.value, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    media = medias[0]
    if media.channel.owner.id != user_id:
        log.warning("owner mismatch", media_type=media_type.value, ulid=ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.forbidden"))

    counted_to = localdate()
    counted_from = counted_to - timedelta(days=period.value - 1)
    previous_from = counted_from - timedelta(days=period.value)
    repo = injector.get(AnalyticsDailyInterface)
    object_types = [AnalyticsObjectType(media_type.value)]
    totals_ret = repo.sum_by_day(DailyFilterOption(owner_id=user_id, object_id=media.id, object_types=object_types, counted_from=previous_from, counted_to=counted_to))
    if totals_ret.is_err:
        return Result.err(totals_ret.err_value)

    sources_ret = repo.sum_by_source_day(DailyFilterOption(owner_id=user_id, object_id=media.id, object_types=object_types, metrics=[AnalyticsMetric.VIEW], counted_from=counted_from, counted_to=counted_to))
    if sources_ret.is_err:
        return Result.err(sources_ret.err_value)

    retention_ids_ret = repo.get_ids(DailyFilterOption(owner_id=user_id, object_id=media.id, object_types=object_types, metrics=[AnalyticsMetric.RETENTION], counted_from=counted_from, counted_to=counted_to), DailySortOption(), DailyPageOption())
    if retention_ids_ret.is_err:
        return Result.err(retention_ids_ret.err_value)

    retention_ids = retention_ids_ret.ok_value
    retention_ret = repo.bulk_get(retention_ids)
    if retention_ret.is_err:
        return Result.err(retention_ret.err_value)

    totals = totals_ret.ok_value
    source_totals = sources_ret.ok_value
    retention_counts = retention_ret.ok_value
    retention = [0] * RETENTION_POSITIONS
    for row in retention_counts:
        retention[row.position] += row.count

    average_ret = repo.sum_by_position(DailyFilterOption(owner_id=user_id, object_types=object_types, metrics=[AnalyticsMetric.RETENTION], counted_from=counted_from, counted_to=counted_to))
    if average_ret.is_err:
        return Result.err(average_ret.err_value)

    average_retention = [0] * RETENTION_POSITIONS
    for position_total in average_ret.ok_value:
        average_retention[position_total.position] += position_total.count

    return Result.ok(AnalyticsMediaDTO(
        media_type=media_type,
        ulid=media.ulid,
        title=media.title,
        thumbnail=create_thumbnail_url(media.thumbnail),
        view_count=media.view_count,
        like_count=media.like_count,
        published_at=media.published_at,
        counted_from=counted_from,
        counted_to=counted_to,
        series=[convert_analytics_dailys(totals, metric, counted_from, period.value) for metric in AnalyticsMetric],
        sources=convert_analytics_sources(source_totals, counted_from, period.value),
        retention=retention,
        average_retention=average_retention,
    ))


@Result.shield_exception()
def get_analytics_compare(user_id: int, metric: AnalyticsCompareMetric) -> Result[list[AnalyticsCompareWorkDTO], AccessError]:
    plan_ret = check_analytics_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    repo = injector.get(AnalyticsInterface)
    daily_repo = injector.get(AnalyticsDailyInterface)
    analytics: list[AnalyticsData] = []
    for media_type in MediaType:
        ids_ret = repo.get_ids(FilterOption(owner_id=user_id, object_type=AnalyticsObjectType(media_type.value), is_deleted=False), SortOption(is_asc=False, sort_type=SortType.PUBLISHED_AT), PageOption(limit=ANALYTICS_COMPARE_LIMIT))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        analytics.extend(objs_ret.ok_value)

    recents = sorted(analytics, key=lambda a: a.published_at, reverse=True)[:ANALYTICS_COMPARE_LIMIT]
    media_map_ret = get_analytics_media_map_data([(MediaType(a.object_type.value), a.object_id) for a in recents])
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    today = localdate()
    works: list[AnalyticsCompareWorkDTO] = []
    for obj in recents:
        media_type = MediaType(obj.object_type.value)
        media = media_map.get((media_type, obj.object_id))
        if media is None:
            continue

        published_on = localdate(obj.published_at)
        counted_to = min(published_on + timedelta(days=ANALYTICS_COMPARE_DAYS), today)
        filter = DailyFilterOption(owner_id=user_id, object_id=obj.object_id, object_types=[obj.object_type], metrics=analytics_compare_metrics(metric), counted_from=published_on, counted_to=counted_to)
        daily_ids_ret = daily_repo.get_ids(filter, DailySortOption(), DailyPageOption())
        if daily_ids_ret.is_err:
            return Result.err(daily_ids_ret.err_value)

        daily_ids = daily_ids_ret.ok_value
        dailys_ret = daily_repo.bulk_get(daily_ids)
        if dailys_ret.is_err:
            return Result.err(dailys_ret.err_value)

        counts = [0] * ((counted_to - published_on).days + 1)
        for daily in dailys_ret.ok_value:
            counts[(daily.counted_on - published_on).days] += -daily.count if daily.metric == AnalyticsMetric.UNLIKE else daily.count

        works.append(AnalyticsCompareWorkDTO(media_type=media_type, ulid=media.ulid, title=media.title, thumbnail=create_thumbnail_url(media.thumbnail), published_at=obj.published_at, counts=counts))

    return Result.ok(works)


@Result.shield_exception()
def increment_media_watch(user_id: int | None, media_type: MediaType, ulid: str, seconds: int, positions: list[int]) -> Result[None, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(MediaFilterOption(ulid=ulid, is_published=True), MediaSortOption(), MediaPageOption(limit=1))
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
    save_ret = atomic_result(lambda: save_watch_data(media_analytics_data(media_type, obj), seconds, positions))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if user_id is not None and seconds > 0:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is not None and user.custom.is_history_saved:
            history_ret = save_watch_history_data(user_id, media_type, obj.id, seconds)
            if history_ret.is_err:
                return Result.err(history_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def increment_media_impression(media_ulids: dict[MediaType, list[str]], source: AnalyticsSource) -> Result[None, FatalError]:
    for media_type, ulids in media_ulids.items():
        if len(ulids) == 0:
            continue

        save_ret = atomic_result(lambda: save_impression_data(media_type, ulids, source))
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

    return Result.ok(None)

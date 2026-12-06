from datetime import date, datetime, time, timedelta
from django.utils.timezone import localdate, make_aware
from myus.domain.analytics.daily.data import AnalyticsDailyData, AnalyticsSourceDayTotalData
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface, FilterOption as DailyFilterOption, PageOption as DailyPageOption, SortOption as DailySortOption
from myus.domain.analytics.data import AnalyticsData, AnalyticsDayTotalData
from myus.domain.analytics.interface import ANALYTICS_COMPARE_DAYS, ANALYTICS_COMPARE_LIMIT, ANALYTICS_POST_LIMIT, ANALYTICS_VIEWER_AGE_MIN, ANALYTICS_VIEWER_AGES, ANALYTICS_VIEWER_FREQUENT_DAYS, ANALYTICS_VIEWER_OCCASIONAL_DAYS, ANALYTICS_WORK_LIMIT, RETENTION_POSITIONS, VIEW_HOURS, AnalyticsInterface, FilterOption, PageOption, SortOption, SortType
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface, FilterOption as ViewerFilterOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.plan import get_plan
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, ProductInterface, SortOption as ProductSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, WriteError
from myus.utils.enum.analytics import AnalyticsCompareMetric, AnalyticsObjectType, AnalyticsMetric, AnalyticsPeriod, AnalyticsSource
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType
from myus.utils.enum.payment import LedgerEntryType, ProductItemType
from myus.utils.functions.common import create_url
from myus.utils.functions.map import analytics_compare_metrics
from myus.utils.functions.transaction import atomic_result
from .convert import convert_analytics_range, media_analytics_data, save_analytics_ids_data, save_watch_data, save_watch_history_data
from .dto import AnalyticsSeriesDTO, AnalyticsSourceDTO, AnalyticsEarningDTO, AnalyticsWorkDTO, AnalyticsSaleDTO, AnalyticsPostDTO, AnalyticsViewerLayerDTO, AnalyticsCompareWorkDTO, AnalyticsDTO, AnalyticsMediaDTO
from ..media.collection.series.convert import MediaDataType, media_image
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
        image=create_url(media_image(media)),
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
def check_analytics_plan_data(user_id: int) -> Result[None, AccessError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    if plan is None or not plan.is_analytics:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.analyticsPlanRequired"))

    return Result.ok(None)


def convert_analytics_dailys(totals: list[AnalyticsDayTotalData], metric: AnalyticsMetric, counted_from: date, days: int) -> AnalyticsSeriesDTO:
    previous_from = counted_from - timedelta(days=days)
    counts = [0] * days
    previous_counts = [0] * days
    for total in totals:
        if total.metric != metric:
            continue
        if total.counted_on >= counted_from:
            counts[(total.counted_on - counted_from).days] += total.count
        else:
            previous_counts[(total.counted_on - previous_from).days] += total.count

    return AnalyticsSeriesDTO(metric=metric, previous_counts=previous_counts, counts=counts)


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

        works.append(AnalyticsCompareWorkDTO(media_type=media_type, ulid=media.ulid, title=media.title, image=create_url(media_image(media)), published_at=obj.published_at, counts=counts))

    return Result.ok(works)


def convert_analytics_sources(totals: list[AnalyticsSourceDayTotalData], counted_from: date, days: int) -> list[AnalyticsSourceDTO]:
    counts_map: dict[AnalyticsSource, list[int]] = {}
    for total in totals:
        counts = counts_map.setdefault(total.source, [0] * days)
        counts[(total.counted_on - counted_from).days] += total.count

    sources = [AnalyticsSourceDTO(source=source, count=sum(counts), counts=counts) for source, counts in counts_map.items()]
    return sorted(sources, key=lambda s: (-s.count, s.source.value))


@Result.shield_exception()
def get_analytics_media_map_data(objects: list[tuple[MediaType, int]]) -> Result[dict[tuple[MediaType, int], MediaDataType], FatalError]:
    media_map: dict[tuple[MediaType, int], MediaDataType] = {}
    for media_type in MediaType:
        ids = [object_id for t, object_id in objects if t == media_type]
        if len(ids) == 0:
            continue

        medias_ret = get_media_repository(media_type).bulk_get(ids)
        if medias_ret.is_err:
            return Result.err(medias_ret.err_value)

        medias = medias_ret.ok_value
        for media in medias:
            media_map[(media_type, media.id)] = media

    return Result.ok(media_map)


@Result.shield_exception()
def get_analytics_works_data(owner_id: int, media_types: list[MediaType], counted_from: date, counted_to: date) -> Result[list[AnalyticsWorkDTO], FatalError]:
    repo = injector.get(AnalyticsDailyInterface)
    object_types = [AnalyticsObjectType(t.value) for t in media_types]
    totals_ret = repo.sum_by_object(DailyFilterOption(owner_id=owner_id, object_types=object_types, metrics=[AnalyticsMetric.VIEW], counted_from=counted_from, counted_to=counted_to), DailyPageOption(limit=ANALYTICS_WORK_LIMIT))
    if totals_ret.is_err:
        return Result.err(totals_ret.err_value)

    totals = totals_ret.ok_value
    media_map_ret = get_analytics_media_map_data([(MediaType(t.object_type.value), t.object_id) for t in totals])
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    works: list[AnalyticsWorkDTO] = []
    for total in totals:
        media_type = MediaType(total.object_type.value)
        key = (media_type, total.object_id)
        if key not in media_map:
            continue

        media = media_map[key]

        works.append(AnalyticsWorkDTO(
            media_type=media_type,
            ulid=media.ulid,
            title=media.title,
            image=create_url(media_image(media)),
            period_view_count=total.count,
            view_count=media.view_count,
        ))

    return Result.ok(works)


@Result.shield_exception()
def get_analytics_viewer_layer_data(owner_id: int, viewed_from: date, viewed_to: date) -> Result[AnalyticsViewerLayerDTO, FatalError]:
    repo = injector.get(AnalyticsViewerInterface)
    totals_ret = repo.count_by_days(ViewerFilterOption(owner_id=owner_id, object_type=AnalyticsObjectType.CHANNEL, viewed_from=viewed_from, viewed_to=viewed_to))
    if totals_ret.is_err:
        return Result.err(totals_ret.err_value)

    totals = totals_ret.ok_value
    once = sum(t.count for t in totals if t.days < ANALYTICS_VIEWER_OCCASIONAL_DAYS)
    occasional = sum(t.count for t in totals if ANALYTICS_VIEWER_OCCASIONAL_DAYS <= t.days < ANALYTICS_VIEWER_FREQUENT_DAYS)
    frequent = sum(t.count for t in totals if t.days >= ANALYTICS_VIEWER_FREQUENT_DAYS)
    return Result.ok(AnalyticsViewerLayerDTO(once=once, occasional=occasional, frequent=frequent))


@Result.shield_exception()
def get_analytics_viewer_age_data(owner_id: int, viewed_from: date, viewed_to: date) -> Result[list[int], FatalError]:
    repo = injector.get(AnalyticsViewerInterface)
    totals_ret = repo.count_by_born_on(ViewerFilterOption(owner_id=owner_id, object_type=AnalyticsObjectType.CHANNEL, viewed_from=viewed_from, viewed_to=viewed_to))
    if totals_ret.is_err:
        return Result.err(totals_ret.err_value)

    counts = [0] * (len(ANALYTICS_VIEWER_AGES) + 1)
    for total in totals_ret.ok_value:
        age = viewed_to.year - total.born_on.year - ((viewed_to.month, viewed_to.day) < (total.born_on.month, total.born_on.day))
        counts[sum(age >= bound for bound in ANALYTICS_VIEWER_AGES)] += total.count

    if sum(counts) < ANALYTICS_VIEWER_AGE_MIN:
        return Result.ok([0] * len(counts))

    return Result.ok(counts)


@Result.shield_exception()
def get_analytics_sales_data(seller_id: int, media_types: list[MediaType], counted_from: date, counted_to: date) -> Result[list[AnalyticsSaleDTO], FatalError]:
    ledger_repo = injector.get(LedgerEntryInterface)
    occurred_from = make_aware(datetime.combine(counted_from, time.min))
    occurred_to = make_aware(datetime.combine(counted_to + timedelta(days=1), time.min))
    entry_types = [LedgerEntryType.SALE, LedgerEntryType.REFUND]
    ids_ret = ledger_repo.get_ids(LedgerEntryFilterOption(seller_id=seller_id, entry_types=entry_types, occurred_from=occurred_from, occurred_to=occurred_to), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    entries_ret = ledger_repo.bulk_get(ids_ret.ok_value)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    if len(entries) == 0:
        return Result.ok([])

    transactions_ret = injector.get(TransactionInterface).bulk_get(list({e.transaction_id for e in entries}))
    if transactions_ret.is_err:
        return Result.err(transactions_ret.err_value)

    price_map = {t.id: t.price_id for t in transactions_ret.ok_value}
    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(price_ids=list(set(price_map.values()))), ProductSortOption(), ProductPageOption())
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    products_ret = product_repo.bulk_get(product_ids_ret.ok_value)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    object_map: dict[int, tuple[MediaType, int]] = {}
    for product in products_ret.ok_value:
        if len(product.items) != 1 or product.items[0].object_type == ProductItemType.CHANNEL:
            continue

        item = product.items[0]
        object_map.update({price.id: (MediaType(item.object_type.value), item.object_id) for price in [product.price, *product.past_prices]})

    totals: dict[tuple[MediaType, int], list[int]] = {}
    for entry in entries:
        obj = object_map.get(price_map[entry.transaction_id])
        if obj is None or obj[0] not in media_types:
            continue

        total = totals.setdefault(obj, [0, 0])
        total[0] += -1 if entry.entry_type == LedgerEntryType.REFUND else 1
        total[1] += entry.amount

    ranks = sorted(totals.items(), key=lambda item: item[1][1], reverse=True)[:ANALYTICS_WORK_LIMIT]
    media_map_ret = get_analytics_media_map_data([obj for obj, _ in ranks])
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    sales: list[AnalyticsSaleDTO] = []
    for obj, (sale_count, amount) in ranks:
        media = media_map.get(obj)
        if media is None:
            continue

        sales.append(AnalyticsSaleDTO(media_type=obj[0], ulid=media.ulid, title=media.title, image=create_url(media_image(media)), sale_count=sale_count, amount=amount))

    return Result.ok(sales)


@Result.shield_exception()
def get_analytics_posts_data(owner_id: int, media_types: list[MediaType], counted_from: date, counted_to: date) -> Result[list[AnalyticsPostDTO], FatalError]:
    repo = injector.get(AnalyticsInterface)
    published_from = make_aware(datetime.combine(counted_from, time.min))
    published_to = make_aware(datetime.combine(counted_to + timedelta(days=1), time.min))
    analytics: list[AnalyticsData] = []
    for media_type in media_types:
        filter = FilterOption(owner_id=owner_id, object_type=AnalyticsObjectType(media_type.value), is_deleted=False, published_from=published_from, published_to=published_to)
        ids_ret = repo.get_ids(filter, SortOption(is_asc=False, sort_type=SortType.PUBLISHED_AT), PageOption(limit=ANALYTICS_POST_LIMIT))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        analytics.extend(objs_ret.ok_value)

    recents = sorted(analytics, key=lambda a: a.published_at, reverse=True)[:ANALYTICS_POST_LIMIT]
    media_map_ret = get_analytics_media_map_data([(MediaType(a.object_type.value), a.object_id) for a in recents])
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    posts: list[AnalyticsPostDTO] = []
    for obj in sorted(recents, key=lambda a: a.published_at):
        media_type = MediaType(obj.object_type.value)
        media = media_map.get((media_type, obj.object_id))
        if media is None:
            continue

        posts.append(AnalyticsPostDTO(media_type=media_type, ulid=media.ulid, title=media.title, published_at=obj.published_at))

    return Result.ok(posts)


@Result.shield_exception()
def get_analytics_earning_data(seller_id: int, previous_from: date, counted_from: date, counted_to: date) -> Result[AnalyticsEarningDTO, FatalError]:
    repo = injector.get(LedgerEntryInterface)
    occurred_from = make_aware(datetime.combine(previous_from, time.min))
    occurred_to = make_aware(datetime.combine(counted_to + timedelta(days=1), time.min))
    entry_types = [LedgerEntryType.TRANSFER, LedgerEntryType.TRANSFER_REVERSAL]
    ids_ret = repo.get_ids(LedgerEntryFilterOption(seller_id=seller_id, entry_types=entry_types, occurred_from=occurred_from, occurred_to=occurred_to), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    entries_ret = repo.bulk_get(ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    counts = [0] * ((counted_to - counted_from).days + 1)
    previous_counts = [0] * len(counts)
    for entry in entries:
        counted_on = localdate(entry.occurred_at)
        if counted_on >= counted_from:
            counts[(counted_on - counted_from).days] -= entry.amount
        else:
            previous_counts[(counted_on - previous_from).days] -= entry.amount

    return Result.ok(AnalyticsEarningDTO(currency=Currency.JPY, previous_counts=previous_counts, counts=counts))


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
def save_impression_data(media_type: MediaType, ulids: list[str], source: AnalyticsSource) -> Result[None, FatalError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(MediaFilterOption(ulids=ulids, is_published=True), MediaSortOption(), MediaPageOption(limit=0))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    analytics_ret = save_analytics_ids_data([media_analytics_data(media_type, obj) for obj in objs])
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    analytics_ids = analytics_ret.ok_value
    daily_repo = injector.get(AnalyticsDailyInterface)
    for analytics_id in analytics_ids:
        count_ret = daily_repo.save(AnalyticsDailyData(id=0, analytics_id=analytics_id, metric=AnalyticsMetric.IMPRESSION, source=source, position=0, count=1, counted_on=localdate()))
        if count_ret.is_err:
            return Result.err(count_ret.err_value)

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

from datetime import date, datetime, time, timedelta
from django.utils.timezone import localdate, make_aware
from myus.domain.analytics.daily.data import AnalyticsDailyData, AnalyticsSourceDayTotalData
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface, FilterOption as DailyFilterOption, PageOption as DailyPageOption
from myus.domain.analytics.data import AnalyticsData, AnalyticsDayTotalData
from myus.domain.analytics.interface import ANALYTICS_POST_LIMIT, ANALYTICS_VIEWER_AGE_MIN, ANALYTICS_VIEWER_AGES, ANALYTICS_VIEWER_FREQUENT_DAYS, ANALYTICS_VIEWER_OCCASIONAL_DAYS, ANALYTICS_WORK_LIMIT, AnalyticsInterface, FilterOption, PageOption, SortOption, SortType
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface, FilterOption as ViewerFilterOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.plan import get_plan
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, ProductInterface, SortOption as ProductSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType
from myus.utils.enum.payment import LedgerEntryType, ProductItemType
from myus.utils.functions.common import create_url
from .convert import media_analytics_data, save_analytics_ids_data
from .dto import AnalyticsSeriesDTO, AnalyticsSourceDTO, AnalyticsEarningDTO, AnalyticsWorkDTO, AnalyticsSaleDTO, AnalyticsPostDTO, AnalyticsViewerLayerDTO
from ..media.collection.series.convert import MediaDataType
from ..media.common import get_media_repository
from ..user.core import get_user_data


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
            thumbnail=create_url(media.thumbnail),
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

        sales.append(AnalyticsSaleDTO(media_type=obj[0], ulid=media.ulid, title=media.title, thumbnail=create_url(media.thumbnail), sale_count=sale_count, amount=amount))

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

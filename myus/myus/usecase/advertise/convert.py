from collections import Counter
from dataclasses import replace
from datetime import date, timedelta
from typing import assert_never
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface
from myus.domain.advertise.log.data import AdvertiseLogData
from myus.domain.advertise.log.interface import AdvertiseLogInterface, FilterOption as LogFilterOption, PageOption as LogPageOption, SortOption as LogSortOption
from myus.domain.advertise.price import ACTIVE_USER_DAYS, ad_charge, ad_price, ad_used_days, format_rate, weekly_price
from myus.domain.analytics.data import AnalyticsData
from myus.domain.analytics.interface import AnalyticsInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.access_log import AccessType
from myus.utils.enum.advertise import AdType, AdFormat, AdLogType, AdLogSource
from myus.utils.enum.i18n import Currency, Region
from myus.utils.enum.media import MediaType
from .dto import AdvertisePriceDTO, AdvertiseReportDTO, AdvertiseReportMediaDTO, AdvertiseReportSourceDTO
from ..access_log.convert import get_active_user_count_data, save_access_data
from ..analytics.convert import save_analytics_ids_data


AD_LOG_INTERVAL = timedelta(minutes=5)
AD_PLAY_LIMIT = 3
AD_LOG_BATCH_SIZE = 1000


@Result.shield_exception()
def save_view_count_data(ad_id: int, view_count: int, ip_address: str) -> Result[int, FatalError]:
    repo = injector.get(AdvertiseInterface)
    access_ret = save_access_data(ip_address, AccessType.ADVERTISE, ad_id)
    if access_ret.is_err:
        return Result.err(access_ret.err_value)

    is_accessed = access_ret.ok_value
    if not is_accessed:
        return Result.ok(view_count)

    view_count_ret = repo.save_view_count(ad_id)
    if view_count_ret.is_err:
        return Result.err(view_count_ret.err_value)

    new_view_count = view_count_ret.ok_value
    return Result.ok(new_view_count)


@Result.shield_exception()
def get_ad_logs_data(filter: LogFilterOption) -> Result[list[AdvertiseLogData], FatalError]:
    repo = injector.get(AdvertiseLogInterface)
    ids_ret = repo.get_ids(filter, LogSortOption(is_asc=True), LogPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    logs: list[AdvertiseLogData] = []
    for i in range(0, len(ids), AD_LOG_BATCH_SIZE):
        objs_ret = repo.bulk_get(ids[i:i + AD_LOG_BATCH_SIZE])
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        logs.extend(objs)

    return Result.ok(logs)


@Result.shield_exception()
def get_ad_click_count_data(ad: AdvertiseData) -> Result[int, FatalError]:
    if ad.type != AdType.ALL:
        return Result.ok(ad.view_count)

    repo = injector.get(AdvertiseLogInterface)
    ids_ret = repo.get_ids(LogFilterOption(advertise_id=ad.id, type=AdLogType.CLICK), LogSortOption(), LogPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(len(ids))


def report_range(ad: AdvertiseData, logs: list[AdvertiseLogData], today: date) -> tuple[date, date]:
    logged = [timezone.localdate(o.created_at) for o in logs]
    ends_on = ad.ends_on if ad.ends_on is not None else today
    starts_on = ad.ends_on - timedelta(days=ad.weeks * 7 - 1) if ad.ends_on is not None else today
    counted_from = min([starts_on, today, *logged])
    counted_to = min(max([ends_on, *logged]), today)
    return counted_from, counted_to


@Result.shield_exception()
def get_ad_report_data(ad: AdvertiseData) -> Result[AdvertiseReportDTO, FatalError]:
    logs_ret = get_ad_logs_data(LogFilterOption(advertise_id=ad.id))
    if logs_ret.is_err:
        return Result.err(logs_ret.err_value)

    logs = logs_ret.ok_value
    plays = [o for o in logs if o.type == AdLogType.PLAY]
    clicks = [o for o in logs if o.type == AdLogType.CLICK]
    repo = injector.get(AnalyticsInterface)
    analytics_ret = repo.bulk_get(list({o.analytics_id for o in clicks}))
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    analytics = analytics_ret.ok_value
    media_type_map = {a.id: MediaType(a.object_type.value) for a in analytics}
    counted_from, counted_to = report_range(ad, logs, timezone.localdate())
    days = [counted_from + timedelta(days=i) for i in range((counted_to - counted_from).days + 1)]
    play_days = Counter(timezone.localdate(o.created_at) for o in plays)
    click_days = Counter(timezone.localdate(o.created_at) for o in clicks)
    source_counts = Counter(o.source for o in clicks)
    media_counts = Counter(media_type_map[o.analytics_id] for o in clicks)
    return Result.ok(AdvertiseReportDTO(
        play_count=len(plays),
        charged_play_count=len([o for o in plays if o.amount > 0]),
        click_count=len(clicks),
        charged_click_count=len([o for o in clicks if o.amount > 0]),
        counted_from=counted_from,
        play_counts=[play_days[d] for d in days],
        click_counts=[click_days[d] for d in days],
        sources=[AdvertiseReportSourceDTO(source=source, count=count) for source, count in source_counts.most_common()],
        medias=[AdvertiseReportMediaDTO(media_type=media_type, count=count) for media_type, count in media_counts.most_common()],
    ))


def viewer_filter(user_id: int | None, ip_address: str) -> LogFilterOption:
    if user_id is not None:
        return LogFilterOption(user_id=user_id)
    return LogFilterOption(ip_address=ip_address)


@Result.shield_exception()
def get_ad_play_count_data(user_id: int | None, ip_address: str) -> Result[Counter[int], FatalError]:
    repo = injector.get(AdvertiseLogInterface)
    today = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    filter = replace(viewer_filter(user_id, ip_address), type=AdLogType.PLAY, created_from=today)
    ids_ret = repo.get_ids(filter, LogSortOption(), LogPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(Counter(o.advertise_id for o in objs))


@Result.shield_exception()
def get_ad_charge_data(ad: AdvertiseData, user_id: int | None, type: AdLogType, ip_address: str) -> Result[int, FatalError]:
    if user_id is None:
        return Result.ok(0)

    match type:
        case AdLogType.PLAY:
            play_count_ret = get_ad_play_count_data(user_id, ip_address)
            if play_count_ret.is_err:
                return Result.err(play_count_ret.err_value)

            play_count = play_count_ret.ok_value
            return Result.ok(ad_charge(ad, type) if play_count[ad.id] < AD_PLAY_LIMIT else 0)
        case AdLogType.CLICK:
            repo = injector.get(AdvertiseLogInterface)
            filter = replace(viewer_filter(user_id, ip_address), advertise_id=ad.id, type=type, is_charged=True)
            ids_ret = repo.get_ids(filter, LogSortOption(), LogPageOption(limit=1))
            if ids_ret.is_err:
                return Result.err(ids_ret.err_value)

            ids = ids_ret.ok_value
            return Result.ok(ad_charge(ad, type) if len(ids) == 0 else 0)
        case _:
            assert_never(type)


@Result.shield_exception()
def save_ad_log_data(ad_id: int, analytics: AnalyticsData, user_id: int | None, type: AdLogType, source: AdLogSource, ip_address: str) -> Result[bool, FatalError]:
    analytics_ids_ret = save_analytics_ids_data([analytics])
    if analytics_ids_ret.is_err:
        return Result.err(analytics_ids_ret.err_value)

    analytics_ids = analytics_ids_ret.ok_value
    analytics_id = analytics_ids[0]
    now = timezone.now()
    repo = injector.get(AdvertiseLogInterface)
    filter = LogFilterOption(advertise_id=ad_id, analytics_id=analytics_id, type=type, source=source, ip_address=ip_address, created_from=now - AD_LOG_INTERVAL)
    ids_ret = repo.get_ids(filter, LogSortOption(), LogPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        return Result.ok(True)

    ad_repo = injector.get(AdvertiseInterface)
    ads_ret = ad_repo.bulk_get([ad_id])
    if ads_ret.is_err:
        return Result.err(ads_ret.err_value)

    ads = ads_ret.ok_value
    ad = ads[0]
    amount_ret = get_ad_charge_data(ad, user_id, type, ip_address)
    if amount_ret.is_err:
        return Result.err(amount_ret.err_value)

    amount = amount_ret.ok_value
    if amount > 0:
        play_amount = ad.play_amount + amount if type == AdLogType.PLAY else ad.play_amount
        click_amount = ad.click_amount + amount if type == AdLogType.CLICK else ad.click_amount
        is_saved_ret = ad_repo.save_amount(ad, play_amount, click_amount)
        if is_saved_ret.is_err:
            return Result.err(is_saved_ret.err_value)

        is_saved = is_saved_ret.ok_value
        if not is_saved:
            return Result.ok(False)

    obj = AdvertiseLogData(id=0, advertise_id=ad_id, analytics_id=analytics_id, user_id=user_id, type=type, source=source, ip_address=ip_address, amount=amount, created_at=now)
    save_ret = repo.bulk_save([obj])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(True)


def is_active(ad: AdvertiseData, today: date) -> bool:
    if ad.type != AdType.ONE:
        return False
    if ad.ends_on is None:
        return True
    return ad.ends_on >= today


def ad_pace(ad: AdvertiseData, today: date) -> float:
    weekly = max(ad.price.amount / max(ad.weeks, 1), 1)
    days = ad_used_days(ad.weeks, ad.ends_on, today) if ad.ends_on is not None and ad.weeks > 0 else 1
    return ad.impression / (weekly * days)


@Result.shield_exception()
def get_ad_price_data(weeks: int, format: AdFormat, regions: list[Region], currency: Currency) -> Result[AdvertisePriceDTO, FatalError]:
    count_ret = get_active_user_count_data(timezone.now() - timedelta(days=ACTIVE_USER_DAYS))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    active_users = count_ret.ok_value
    return Result.ok(AdvertisePriceDTO(
        rate=format_rate(format),
        weekly=weekly_price(active_users, regions, currency),
        price=ad_price(active_users, weeks, format, regions, currency),
    ))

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
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.access_log import AccessType
from myus.utils.enum.advertise import AdType, AdFormat, AdLogType, AdLogSource
from myus.utils.enum.i18n import Currency, Region
from .dto import AdvertisePriceDTO
from ..access_log.convert import get_active_user_count_data, save_access_data
from ..analytics.convert import save_analytics_ids_data


AD_LOG_INTERVAL = timedelta(minutes=5)
AD_PLAY_LIMIT = 3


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

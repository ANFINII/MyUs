from datetime import date, timedelta
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface
from myus.domain.advertise.log.data import AdvertiseLogData
from myus.domain.advertise.log.interface import AdvertiseLogInterface, FilterOption as LogFilterOption, PageOption as LogPageOption, SortOption as LogSortOption
from myus.domain.advertise.price import ACTIVE_USER_DAYS, ad_price, ad_used_days, format_rate, weekly_price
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
def save_ad_log_data(ad_id: int, analytics: AnalyticsData, user_id: int | None, type: AdLogType, source: AdLogSource, ip_address: str) -> Result[None, FatalError]:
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
        return Result.ok(None)

    obj = AdvertiseLogData(id=0, advertise_id=ad_id, analytics_id=analytics_id, user_id=user_id, type=type, source=source, ip_address=ip_address, created_at=now)
    save_ret = repo.bulk_save([obj])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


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

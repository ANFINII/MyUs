from datetime import date, timedelta
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface
from myus.domain.advertise.price import ACTIVE_USER_DAYS, advertise_price, format_rate, weekly_price
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.access_log import AccessType
from myus.utils.enum.advertise import AdvertiseType, AdvertiseFormat
from myus.utils.enum.i18n import Currency, Region
from ..access_log._convert import get_active_user_count_data, save_access_data
from ..dto.advertise import AdvertisePriceDTO


@Result.shield_exception()
def save_read_data(advertise_id: int, read: int, ip_address: str) -> Result[int, FatalError]:
    repo = injector.get(AdvertiseInterface)
    access_ret = save_access_data(ip_address, AccessType.ADVERTISE, advertise_id)
    if access_ret.is_err:
        return Result.err(access_ret.err_value)

    is_accessed = access_ret.ok_value
    if not is_accessed:
        return Result.ok(read)

    read_ret = repo.save_read(advertise_id)
    if read_ret.is_err:
        return Result.err(read_ret.err_value)

    new_read = read_ret.ok_value
    return Result.ok(new_read)


def is_active(ad: AdvertiseData, today: date) -> bool:
    if ad.type != AdvertiseType.ONE:
        return False
    if ad.period is None:
        return True
    return ad.period >= today


def advertise_pace(ad: AdvertiseData, today: date) -> float:
    weekly = max(ad.price.amount / max(ad.weeks, 1), 1)
    days = 1
    if ad.period is not None and ad.weeks > 0:
        start = ad.period - timedelta(days=ad.weeks * 7 - 1)
        days = max((today - start).days + 1, 1)
    return ad.impression / (weekly * days)


@Result.shield_exception()
def get_advertise_price_data(weeks: int, format: AdvertiseFormat, regions: list[Region], currency: Currency) -> Result[AdvertisePriceDTO, FatalError]:
    count_ret = get_active_user_count_data(timezone.now() - timedelta(days=ACTIVE_USER_DAYS))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    active_users = count_ret.ok_value
    return Result.ok(AdvertisePriceDTO(
        rate=format_rate(format),
        weekly=weekly_price(active_users, regions, currency),
        price=advertise_price(active_users, weeks, format, regions, currency),
    ))

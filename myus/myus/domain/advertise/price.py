from dataclasses import dataclass
from datetime import date, timedelta
from typing import assert_never
from myus.utils.enum.advertise import AdFormat, AdLogType
from myus.utils.enum.i18n import Currency, Region
from .data import AdvertiseData
from ..payment.data import MoneyData


ACTIVE_USER_DAYS = 30
AD_PLAY_PRICE = 2
AD_CLICK_PRICE = 20
AD_CLICK_LIMIT_RATE = 50
AD_SHARE_RATE = 70
AD_SHARE_MIN = 1000
AD_SHARE_SUBSCRIBER_MIN = 100
AD_SHARE_VIEW_MIN = 5000
AD_SHARE_VIEW_DAYS = 90
AD_SHARE_TRANSFER_DAY = 10


@dataclass(frozen=True, slots=True)
class PriceTier:
    rate: int
    max_users: int | None


PRICE_TIERS = [
    PriceTier(rate=1, max_users=1000),
    PriceTier(rate=3, max_users=10000),
    PriceTier(rate=10, max_users=None),
]


def ad_format(duration: float) -> AdFormat:
    if duration <= 0:
        return AdFormat.IMAGE
    return AdFormat.VIDEO


def format_rate(format: AdFormat) -> int:
    match format:
        case AdFormat.IMAGE:
            return 100
        case AdFormat.VIDEO:
            return 200
        case _:
            assert_never(format)


def region_prices(region: Region) -> list[MoneyData]:
    match region:
        case Region.KANTO:
            return [MoneyData(amount=300, currency=Currency.JPY)]
        case Region.KINKI | Region.CHUBU:
            return [MoneyData(amount=200, currency=Currency.JPY)]
        case Region.TOHOKU | Region.CHUGOKU | Region.SHIKOKU | Region.KYUSHU | Region.OVERSEAS:
            return [MoneyData(amount=100, currency=Currency.JPY)]
        case _:
            assert_never(region)


def tier_rate(active_users: int) -> int:
    tier = next(t for t in PRICE_TIERS if t.max_users is None or active_users <= t.max_users)
    return tier.rate


def regions_price(regions: list[Region], currency: Currency) -> MoneyData:
    amount = sum(next(p.amount for p in region_prices(r) if p.currency == currency) for r in set(regions))
    return MoneyData(amount=amount, currency=currency)


def weekly_price(active_users: int, regions: list[Region], currency: Currency) -> MoneyData:
    regions_money = regions_price(regions, currency)
    return MoneyData(amount=regions_money.amount * tier_rate(active_users), currency=currency)


def ad_price(active_users: int, weeks: int, format: AdFormat, regions: list[Region], currency: Currency) -> MoneyData:
    weekly = weekly_price(active_users, regions, currency)
    return MoneyData(amount=weekly.amount * weeks * format_rate(format) // 100, currency=currency)


def ad_used_days(weeks: int, period: date, today: date) -> int:
    start = period - timedelta(days=weeks * 7 - 1)
    return max((today - start).days + 1, 1)


def ad_log_price(type: AdLogType) -> int:
    match type:
        case AdLogType.PLAY:
            return AD_PLAY_PRICE
        case AdLogType.CLICK:
            return AD_CLICK_PRICE
        case _:
            assert_never(type)


def ad_rest(ad: AdvertiseData) -> int:
    return max(ad.price.amount - ad.play_amount - ad.click_amount, 0)


def ad_charge(ad: AdvertiseData, type: AdLogType) -> int:
    rest = ad_rest(ad)
    if type == AdLogType.CLICK and ad.format == AdFormat.VIDEO:
        rest = min(rest, max(ad.price.amount * AD_CLICK_LIMIT_RATE // 100 - ad.click_amount, 0))
    return min(ad_log_price(type), rest)


def ad_share(amount: int) -> int:
    return amount * AD_SHARE_RATE // 100


def ad_work_share(amount: int) -> int:
    return (amount * AD_SHARE_RATE + 50) // 100

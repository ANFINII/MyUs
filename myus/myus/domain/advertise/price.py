from dataclasses import dataclass
from datetime import date, timedelta
from typing import assert_never
from myus.utils.enum.advertise import AdvertiseFormat
from myus.utils.enum.i18n import Currency, Region
from ..payment.data import Money


ACTIVE_USER_DAYS = 30
ADVERTISE_CANCEL_DAYS = 3


@dataclass(frozen=True, slots=True)
class PriceTier:
    rate: int
    max_users: int | None


PRICE_TIERS = [
    PriceTier(rate=1, max_users=1000),
    PriceTier(rate=3, max_users=10000),
    PriceTier(rate=10, max_users=None),
]


def advertise_format(duration: float) -> AdvertiseFormat:
    if duration <= 0:
        return AdvertiseFormat.IMAGE
    return AdvertiseFormat.VIDEO


def format_rate(format: AdvertiseFormat) -> int:
    match format:
        case AdvertiseFormat.IMAGE:
            return 100
        case AdvertiseFormat.VIDEO:
            return 200
        case _:
            assert_never(format)


def region_prices(region: Region) -> list[Money]:
    match region:
        case Region.KANTO:
            return [Money(amount=300, currency=Currency.JPY), Money(amount=200, currency=Currency.USD)]
        case Region.KINKI | Region.CHUBU:
            return [Money(amount=200, currency=Currency.JPY), Money(amount=150, currency=Currency.USD)]
        case Region.TOHOKU | Region.CHUGOKU | Region.SHIKOKU | Region.KYUSHU | Region.OVERSEAS:
            return [Money(amount=100, currency=Currency.JPY), Money(amount=100, currency=Currency.USD)]
        case _:
            assert_never(region)


def tier_rate(active_users: int) -> int:
    tier = next(t for t in PRICE_TIERS if t.max_users is None or active_users <= t.max_users)
    return tier.rate


def regions_price(regions: list[Region], currency: Currency) -> Money:
    amount = sum(next(p.amount for p in region_prices(r) if p.currency == currency) for r in set(regions))
    return Money(amount=amount, currency=currency)


def weekly_price(active_users: int, regions: list[Region], currency: Currency) -> Money:
    regions_money = regions_price(regions, currency)
    return Money(amount=regions_money.amount * tier_rate(active_users), currency=currency)


def advertise_price(active_users: int, weeks: int, format: AdvertiseFormat, regions: list[Region], currency: Currency) -> Money:
    weekly = weekly_price(active_users, regions, currency)
    return Money(amount=weekly.amount * weeks * format_rate(format) // 100, currency=currency)


def advertise_used_days(weeks: int, period: date, today: date) -> int:
    start = period - timedelta(days=weeks * 7 - 1)
    return max((today - start).days + 1, 1)


def advertise_refund(price: Money, weeks: int, used_days: int) -> Money:
    days = weeks * 7
    return Money(amount=price.amount * max(days - used_days, 0) // days, currency=price.currency)

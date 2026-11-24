from dataclasses import dataclass
from typing import assert_never
from myus.utils.enum.advertise import AdvertiseFormat
from myus.utils.enum.i18n import Currency
from ..payment.data import Money


ACTIVE_USER_DAYS = 30
ADVERTISE_SHORT_SECONDS = 15
ADVERTISE_LONG_SECONDS = 30


@dataclass(frozen=True, slots=True)
class PriceTier:
    prices: list[Money]
    max_users: int | None


PRICE_TIERS = [
    PriceTier(prices=[Money(amount=300, currency=Currency.JPY), Money(amount=200, currency=Currency.USD)], max_users=1000),
    PriceTier(prices=[Money(amount=1000, currency=Currency.JPY), Money(amount=700, currency=Currency.USD)], max_users=10000),
    PriceTier(prices=[Money(amount=3000, currency=Currency.JPY), Money(amount=2000, currency=Currency.USD)], max_users=None),
]


def advertise_format(duration: float) -> AdvertiseFormat:
    if duration <= 0:
        return AdvertiseFormat.IMAGE
    if duration <= ADVERTISE_SHORT_SECONDS:
        return AdvertiseFormat.SHORT
    if duration <= ADVERTISE_LONG_SECONDS:
        return AdvertiseFormat.LONG
    return AdvertiseFormat.EXTENDED


def format_rate(format: AdvertiseFormat) -> int:
    match format:
        case AdvertiseFormat.IMAGE:
            return 100
        case AdvertiseFormat.SHORT:
            return 150
        case AdvertiseFormat.LONG:
            return 200
        case AdvertiseFormat.EXTENDED:
            return 300
        case _:
            assert_never(format)


def weekly_price(active_users: int, currency: Currency) -> Money:
    tier = next(t for t in PRICE_TIERS if t.max_users is None or active_users <= t.max_users)
    return next(p for p in tier.prices if p.currency == currency)


def advertise_price(active_users: int, weeks: int, format: AdvertiseFormat, currency: Currency) -> Money:
    weekly = weekly_price(active_users, currency)
    return Money(amount=weekly.amount * weeks * format_rate(format) // 100, currency=currency)

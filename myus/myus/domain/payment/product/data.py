from dataclasses import dataclass
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PriceInterval, PriceType, ProductType


@dataclass(frozen=True, slots=True)
class PriceData:
    id: int
    ulid: str
    type: PriceType
    interval: PriceInterval | None
    currency: Currency
    amount: int


@dataclass(frozen=True, slots=True)
class ProductData:
    id: int
    ulid: str
    owner_id: int
    type: ProductType
    object_id: int
    price: PriceData

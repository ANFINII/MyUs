from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PriceInterval, PriceType, ProductItemType, ProductStatus, ProductType


@dataclass(frozen=True, slots=True)
class ProductData:
    id: int
    ulid: str
    owner_id: int
    type: ProductType
    name: str
    description: str
    perks: list[str]
    status: ProductStatus
    items: list[ProductItemData]
    price: PriceData
    past_prices: list[PriceData]


@dataclass(frozen=True, slots=True)
class ProductItemData:
    object_type: ProductItemType
    object_id: int


@dataclass(frozen=True, slots=True)
class PriceData:
    id: int
    ulid: str
    type: PriceType
    interval: PriceInterval | None
    currency: Currency
    amount: int
    created_at: datetime
    externals: list[PriceExternalData]


@dataclass(frozen=True, slots=True)
class PriceExternalData:
    id: int
    external_id: str
    provider: PaymentProvider

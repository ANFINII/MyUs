from dataclasses import dataclass
from myus.utils.enum.payment import ProductItemType, ProductType
from ..price.data import PriceData


@dataclass(frozen=True, slots=True)
class ProductItemData:
    object_type: ProductItemType
    object_id: int


@dataclass(frozen=True, slots=True)
class ProductData:
    id: int
    ulid: str
    owner_id: int
    type: ProductType
    name: str
    is_active: bool
    price: PriceData
    items: list[ProductItemData]

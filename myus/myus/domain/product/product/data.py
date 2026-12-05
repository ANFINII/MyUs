from dataclasses import dataclass
from myus.utils.enum.payment import ProductItemType, ProductStatus, ProductType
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
    status: ProductStatus
    price: PriceData
    items: list[ProductItemData]

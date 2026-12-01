from dataclasses import dataclass
from myus.utils.enum.payment import ProductType
from ..data import MoneyData


@dataclass(frozen=True, slots=True)
class ProductData:
    id: int
    ulid: str
    seller_id: int
    object_id: int
    type: ProductType
    price: MoneyData

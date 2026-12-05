from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import ProductItemType, ProductType
from .data import PriceData, PriceExternalData, ProductData


class SortType(Enum):
    ID = auto()


class PriceSortType(Enum):
    CREATED_AT = auto()


class PriceExternalSortType(Enum):
    CREATED_AT = auto()


@dataclass(frozen=True, slots=True)
class FilterOption:
    ulid: str = ""
    owner_id: int = 0
    type: ProductType | None = None
    name: str = ""
    price_ids: list[int] = field(default_factory=list)
    object_type: ProductItemType | None = None
    object_ids: list[int] = field(default_factory=list)


@dataclass(frozen=True, slots=True)
class PriceFilterOption:
    ulid: str = ""
    product_id: int = 0
    created_before: datetime | None = None


@dataclass(frozen=True, slots=True)
class PriceExternalFilterOption:
    price_id: int = 0
    external_id: str = ""
    provider: str = ""


@dataclass(frozen=True, slots=True)
class SortOption:
    is_asc: bool = True
    sort_type: SortType = SortType.ID


@dataclass(frozen=True, slots=True)
class PriceSortOption:
    is_asc: bool = True
    sort_type: PriceSortType = PriceSortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PriceExternalSortOption:
    is_asc: bool = True
    sort_type: PriceExternalSortType = PriceExternalSortType.CREATED_AT


@dataclass(frozen=True, slots=True)
class PageOption:
    limit: int = 0
    offset: int = 0


class ProductInterface(ABC):
    @abstractmethod
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get(self, ids: list[int]) -> Result[list[ProductData], FatalError]:
        ...

    @abstractmethod
    def bulk_save(self, objs: list[ProductData]) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def get_price_ids(self, filter: PriceFilterOption, sort: PriceSortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get_price(self, ids: list[int]) -> Result[list[PriceData], FatalError]:
        ...

    @abstractmethod
    def get_price_external_ids(self, filter: PriceExternalFilterOption, sort: PriceExternalSortOption, page: PageOption) -> Result[list[int], FatalError]:
        ...

    @abstractmethod
    def bulk_get_price_external(self, ids: list[int]) -> Result[list[PriceExternalData], FatalError]:
        ...

    @abstractmethod
    def bulk_save_price_external(self, objs: list[PriceExternalData]) -> Result[list[int], FatalError]:
        ...

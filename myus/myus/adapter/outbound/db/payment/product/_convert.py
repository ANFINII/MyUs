from django_ulid.models import ulid
from myus.db.models.payment import Price, Product
from myus.domain.payment.product.data import PriceData, ProductData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PriceInterval, PriceType, ProductType


def convert_price(obj: Price) -> PriceData:
    return PriceData(
        id=obj.id,
        ulid=obj.ulid,
        type=PriceType(obj.type),
        interval=PriceInterval(obj.interval) if obj.interval else None,
        currency=Currency(obj.currency),
        amount=obj.amount,
    )


def convert_data(obj: Product) -> ProductData:
    return ProductData(
        id=obj.id,
        ulid=obj.ulid,
        owner_id=obj.owner_id or 0,
        type=ProductType(obj.type),
        object_id=obj.object_id,
        price=convert_price(obj.prices.all()[0]),
    )


def marshal_data(data: ProductData) -> Product:
    return Product(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        owner_id=data.owner_id if data.owner_id != 0 else None,
        type=data.type,
        object_id=data.object_id,
    )


def marshal_price(product_id: int, data: PriceData) -> Price:
    return Price(
        ulid=data.ulid if data.ulid else ulid.new(),
        product_id=product_id,
        type=data.type,
        interval=data.interval or "",
        currency=data.currency,
        amount=data.amount,
    )


def is_same_price(obj: Price | None, data: PriceData) -> bool:
    return obj is not None and obj.type == data.type and obj.interval == (data.interval or "") and obj.currency == data.currency and obj.amount == data.amount

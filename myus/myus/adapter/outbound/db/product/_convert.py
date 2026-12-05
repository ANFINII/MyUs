from django_ulid.models import ulid
from typing import assert_never
from myus.db.models.product import Price, PriceExternal, Product, ProductItem
from myus.domain.product.data import PriceData, PriceExternalData, ProductData, ProductItemData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PriceInterval, PriceType, ProductItemType, ProductStatus, ProductType


def item_field(object_type: ProductItemType) -> str:
    match object_type:
        case ProductItemType.CHANNEL:
            return "channel"
        case ProductItemType.AUDIO:
            return "audio"
        case ProductItemType.BLOG:
            return "blog"
        case ProductItemType.COMIC:
            return "comic"
        case ProductItemType.PICTURE:
            return "picture"
        case ProductItemType.CHAT:
            return "chat"
        case _:
            assert_never(object_type)


def convert_item(obj: ProductItem) -> ProductItemData:
    object_type = next(t for t in ProductItemType if getattr(obj, f"{item_field(t)}_id") is not None)
    return ProductItemData(object_type=object_type, object_id=getattr(obj, f"{item_field(object_type)}_id"))


def convert_price_data(obj: Price) -> PriceData:
    return PriceData(
        id=obj.id,
        ulid=obj.ulid,
        type=PriceType(obj.type),
        interval=PriceInterval(obj.interval) if obj.interval else None,
        currency=Currency(obj.currency),
        amount=obj.amount,
    )


def convert_price_external_data(obj: PriceExternal) -> PriceExternalData:
    return PriceExternalData(
        id=obj.id,
        price_id=obj.price_id,
        external_id=obj.external_id,
        provider=PaymentProvider(obj.provider),
    )


def convert_data(obj: Product) -> ProductData:
    return ProductData(
        id=obj.id,
        ulid=obj.ulid,
        owner_id=obj.owner_id or 0,
        type=ProductType(obj.type),
        name=obj.name,
        status=ProductStatus(obj.status),
        price=convert_price_data(obj.prices.all()[0]),
        items=[convert_item(i) for i in obj.items.all()],
    )


def marshal_data(data: ProductData) -> Product:
    return Product(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        owner_id=data.owner_id if data.owner_id != 0 else None,
        type=data.type,
        name=data.name,
        status=data.status,
    )


def marshal_item(product_id: int, data: ProductItemData) -> ProductItem:
    return ProductItem(product_id=product_id, **{f"{item_field(data.object_type)}_id": data.object_id})


def marshal_price(product_id: int, data: PriceData) -> Price:
    return Price(
        ulid=data.ulid if data.ulid else ulid.new(),
        product_id=product_id,
        type=data.type,
        interval=data.interval or "",
        currency=data.currency,
        amount=data.amount,
    )


def marshal_price_external_data(data: PriceExternalData) -> PriceExternal:
    return PriceExternal(
        id=data.id if data.id != 0 else None,
        price_id=data.price_id,
        external_id=data.external_id,
        provider=data.provider,
    )


def is_same_price(obj: Price | None, data: PriceData) -> bool:
    return obj is not None and obj.type == data.type and obj.interval == (data.interval or "") and obj.currency == data.currency and obj.amount == data.amount

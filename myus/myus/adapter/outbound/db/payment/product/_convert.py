from django_ulid.models import ulid
from myus.db.models.payment import Product
from myus.domain.payment.data import MoneyData
from myus.domain.payment.product.data import ProductData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import ProductType


def convert_data(obj: Product) -> ProductData:
    return ProductData(
        id=obj.id,
        ulid=obj.ulid,
        owner_id=obj.owner_id or 0,
        type=ProductType(obj.type),
        object_id=obj.object_id,
        price=MoneyData(amount=obj.price, currency=Currency(obj.currency)),
    )


def marshal_data(data: ProductData) -> Product:
    return Product(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        owner_id=data.owner_id if data.owner_id != 0 else None,
        type=data.type,
        object_id=data.object_id,
        price=data.price.amount,
        currency=data.price.currency,
    )

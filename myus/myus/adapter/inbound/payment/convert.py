from myus.domain.product.product.data import ProductData
from .schema import MoneyOut, ProductOut


def convert_product(product: ProductData | None) -> ProductOut | None:
    if product is None:
        return None

    return ProductOut(ulid=product.ulid, status=product.status, price=MoneyOut(amount=product.price.amount, currency=product.price.currency))

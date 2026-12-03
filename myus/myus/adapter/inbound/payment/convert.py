from myus.domain.payment.product.data import ProductData
from .schema import MoneyOut, ProductOut


def convert_product(product: ProductData | None) -> ProductOut | None:
    if product is None:
        return None

    return ProductOut(ulid=product.ulid, is_active=product.is_active, price=MoneyOut(amount=product.price.amount, currency=product.price.currency))

import pytest
from collections.abc import Callable
from myus.db.models.channel import Channel
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.usecase.product.core import create_product_checkout
from myus.utils.common.result import ValidationError
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import PriceType, ProductStatus, ProductType


@pytest.mark.django_db
def test_stopped_product_is_not_sold(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    product = Product.objects.create(owner=seller, type=ProductType.HIRES, status=ProductStatus.STOPPED, perks=[])
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.ONE_TIME, currency=Currency.JPY, amount=500)

    ret = create_product_checkout(buyer.id, str(product.ulid), Locale.JA)

    assert ret.is_err
    assert isinstance(ret.err_value, ValidationError)
    assert ret.err_value.message == "error.saleClosed"

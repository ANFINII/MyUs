import pytest
from collections.abc import Callable
from django.utils import timezone
from myus.db.models.channel import Channel
from myus.db.models.media import Blog
from myus.db.models.metadata import Category
from myus.db.models.payment import PaymentSeller
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.domain.payment.provider.data import CheckoutCreatedData, CheckoutData, CheckoutResult, CheckoutSessionData
from myus.usecase.product.core import create_product_checkout
from myus.utils.common.result import FatalError, Result, ValidationError
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import PaymentProvider, PriceType, ProductStatus, ProductType
from myus.utils.enum.user import PlanName
from tests.fakes import FakePayment


@pytest.mark.django_db
def test_stopped_product_is_not_sold(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    product = Product.objects.create(owner=seller, type=ProductType.HIRES, status=ProductStatus.STOPPED)
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.ONE_TIME, currency=Currency.JPY, amount=500)

    ret = create_product_checkout(buyer.id, str(product.ulid), Locale.JA)

    assert ret.is_err
    assert isinstance(ret.err_value, ValidationError)
    assert ret.err_value.message == "error.saleClosed"


@pytest.mark.django_db
def test_product_of_free_seller_is_sold_at_same_price(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    checkouts: list[CheckoutData] = []

    def create_checkout(input: CheckoutData) -> Result[CheckoutResult, FatalError]:
        checkouts.append(input)
        return Result.ok(CheckoutCreatedData(session=CheckoutSessionData(external_id="cs_1", provider=PaymentProvider.STRIPE, redirect_url="https://example.com/checkout")))

    monkeypatch.setattr(fake_payment, "create_checkout", create_checkout)
    seller = make_user("bob")
    buyer = make_user("alice")
    PaymentSeller.objects.create(user=seller, external_id="acct_1", provider=PaymentProvider.STRIPE, is_enabled=True)
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    category = Category.objects.create(jp_name="その他", en_name="Other")
    blog = Blog.objects.create(channel=channel, category=category, title="記事", content="記事", richtext="記事", is_promotion=False, is_limited=False, is_published=True, published_at=timezone.now())
    product = Product.objects.create(owner=seller, type=ProductType.BLOG, status=ProductStatus.ON_SALE)
    ProductItem.objects.create(product=product, blog=blog)
    Price.objects.create(product=product, type=PriceType.ONE_TIME, currency=Currency.JPY, amount=300)
    assert seller.user_plan.plan == PlanName.FREE

    ret = create_product_checkout(buyer.id, str(product.ulid), Locale.JA)

    assert ret.is_ok, ret
    assert [c.price.amount for c in checkouts] == [300]

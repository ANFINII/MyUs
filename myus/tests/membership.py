from dataclasses import replace
from datetime import datetime, timezone
from myus.db.models.channel import Channel
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.usecase.payment.subscription.convert import save_provider_subscription_data
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PriceInterval, PriceType, ProductType, SubscriptionStatus
from tests.fakes import FakePayment, provider_subscription


def open_membership(owner: User, amount: int) -> Product:
    channel = Channel.objects.create(owner=owner, name="channel", is_default=False)
    product = Product.objects.create(owner=owner, type=ProductType.MEMBERSHIP)
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=amount)
    return product


def join(fake_payment: FakePayment, member: User, product: Product) -> None:
    subscription = replace(provider_subscription("sub_m1", member.ulid, str(product.ulid), SubscriptionStatus.ACTIVE), started_at=datetime(2026, 9, 1, tzinfo=timezone.utc))
    fake_payment.subscriptions["sub_m1"] = subscription
    ret = save_provider_subscription_data(subscription, datetime(2026, 9, 1, tzinfo=timezone.utc))
    assert ret.is_ok, ret


def change_price(product: Product, amount: int) -> Price:
    Price.objects.filter(product=product).update(is_active=False)
    return Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=amount)

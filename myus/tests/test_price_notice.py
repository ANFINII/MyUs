import pytest
from collections.abc import Callable
from dataclasses import replace
from datetime import datetime, timezone
from django.core.mail import EmailMessage
from myus.db.models.channel import Channel
from myus.db.models.notification import Notification
from myus.db.models.payment import PriceNotice
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.usecase.payment.subscription.convert import save_provider_subscription_data
from myus.usecase.payment.subscription.core import notify_price_changes
from myus.utils.enum.i18n import Currency
from myus.utils.enum.notification import NotificationObjectType, NotificationType
from myus.utils.enum.payment import PriceInterval, PriceType, ProductType, SubscriptionStatus
from tests.fakes import FakePayment, provider_subscription


def open_membership(owner: User, amount: int) -> Product:
    channel = Channel.objects.create(owner=owner, name="channel", is_default=False)
    product = Product.objects.create(owner=owner, type=ProductType.MEMBERSHIP, perks=[])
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


@pytest.mark.django_db
def test_price_change_is_notified_once(make_user: Callable[[str], User], fake_payment: FakePayment, mailoutbox: list[EmailMessage]) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)
    new_price = change_price(product, 600)

    first = notify_price_changes()
    second = notify_price_changes()

    assert first.is_ok and first.ok_value == 1
    assert second.is_ok and second.ok_value == 0
    assert len(mailoutbox) == 1
    assert "500円" in str(mailoutbox[0].body) and "600円" in str(mailoutbox[0].body)
    assert list(PriceNotice.objects.values_list("price_id", flat=True)) == [new_price.id]
    assert list(Notification.objects.values_list("type_name", "object_type", "object_id")) == [(NotificationType.PRICE_UP, NotificationObjectType.PRICE, new_price.id)]


@pytest.mark.django_db
def test_same_price_is_not_notified(make_user: Callable[[str], User], fake_payment: FakePayment, mailoutbox: list[EmailMessage]) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)

    ret = notify_price_changes()

    assert ret.is_ok and ret.ok_value == 0
    assert len(mailoutbox) == 0

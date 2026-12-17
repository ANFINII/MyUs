import pytest
from collections.abc import Callable
from dataclasses import replace
from datetime import datetime, timezone
from myus.db.models.channel import Channel
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.domain.payment.provider.data import CancelFailedData
from myus.usecase.payment.membership.core import delete_membership
from myus.usecase.payment.subscription.convert import save_provider_subscription_data
from myus.utils.common.result import ValidationError
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import CancelError, PriceInterval, PriceType, ProductStatus, ProductType, SubscriptionStatus
from tests.fakes import FakePayment, provider_subscription


def open_membership(owner: User) -> tuple[Channel, Product]:
    channel = Channel.objects.create(owner=owner, name="channel", is_default=False)
    product = Product.objects.create(owner=owner, type=ProductType.MEMBERSHIP, perks=[])
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=500)
    return channel, product


def join(fake_payment: FakePayment, member: User, product: Product, external_id: str) -> None:
    subscription = replace(provider_subscription(external_id, member.ulid, str(product.ulid), SubscriptionStatus.ACTIVE), customer_id=f"cus_{external_id}", started_at=datetime(2026, 9, 1, tzinfo=timezone.utc))
    fake_payment.subscriptions[external_id] = subscription
    ret = save_provider_subscription_data(subscription, datetime(2026, 9, 1, tzinfo=timezone.utc))
    assert ret.is_ok, ret


@pytest.mark.django_db
def test_close_cancels_members_and_stops_sale(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    owner = make_user("bob")
    channel, product = open_membership(owner)
    join(fake_payment, make_user("alice"), product, "sub_m1")
    join(fake_payment, make_user("carol"), product, "sub_m2")

    ret = delete_membership(owner.id, channel.ulid)

    assert ret.is_ok, ret
    assert sorted(fake_payment.canceled_ids) == ["sub_m1", "sub_m2"]
    assert Product.objects.get(id=product.id).status == ProductStatus.STOPPED


@pytest.mark.django_db
def test_close_cancel_failure_keeps_sale(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    owner = make_user("bob")
    channel, product = open_membership(owner)
    join(fake_payment, make_user("alice"), product, "sub_m1")
    fake_payment.cancel_result = CancelFailedData(error=CancelError.PROVIDER_REJECTED, message="rejected")

    ret = delete_membership(owner.id, channel.ulid)

    assert ret.is_err
    assert isinstance(ret.err_value, ValidationError)
    assert ret.err_value.message == "error.cancelFailed"
    assert Product.objects.get(id=product.id).status == ProductStatus.ON_SALE

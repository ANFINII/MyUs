import pytest
from collections.abc import Callable
from dataclasses import replace
from datetime import datetime, timedelta, timezone
from myus.db.models.channel import Channel
from myus.db.models.product import Price, Product, ProductItem
from myus.db.models.user import User
from myus.domain.payment.provider.data import CancelFailedData
from myus.usecase.auth.core import cancel_banned_contracts
from myus.usecase.payment.membership.core import create_membership_checkout
from myus.usecase.payment.subscription.convert import save_provider_subscription_data
from myus.utils.common.result import ValidationError
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import CancelError, PriceInterval, PriceType, ProductStatus, ProductType, SubscriptionStatus
from myus.utils.enum.user import PlanName
from tests.fakes import FakePayment, provider_subscription


def ban(user: User) -> None:
    User.objects.filter(id=user.id).update(banned_at=datetime.now(timezone.utc) - timedelta(minutes=1), is_active=False)


def open_membership(owner: User, status: ProductStatus = ProductStatus.ON_SALE) -> tuple[Channel, Product]:
    channel = Channel.objects.create(owner=owner, name="channel", is_default=False)
    product = Product.objects.create(owner=owner, type=ProductType.MEMBERSHIP, status=status)
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=500)
    return channel, product


def subscribe(fake_payment: FakePayment, user: User, product_code: str, external_id: str) -> None:
    subscription = replace(provider_subscription(external_id, user.ulid, product_code, SubscriptionStatus.ACTIVE), customer_id=f"cus_{external_id}", started_at=datetime(2026, 9, 1, tzinfo=timezone.utc))
    fake_payment.subscriptions[external_id] = subscription
    ret = save_provider_subscription_data(subscription, datetime(2026, 9, 1, tzinfo=timezone.utc))
    assert ret.is_ok, ret


def cancel() -> int:
    ret = cancel_banned_contracts()
    assert ret.is_ok, ret
    count = ret.ok_value
    return count


@pytest.mark.django_db
def test_ban_cancels_own_contracts_and_channel_members(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    owner = make_user("bob")
    other = make_user("dave")
    _, product = open_membership(owner)
    _, stopped = open_membership(owner, ProductStatus.STOPPED)
    _, other_product = open_membership(other)
    subscribe(fake_payment, owner, PlanName.PREMIUM, "sub_plan")
    subscribe(fake_payment, owner, str(other_product.ulid), "sub_join")
    subscribe(fake_payment, make_user("alice"), str(product.ulid), "sub_m1")
    subscribe(fake_payment, make_user("carol"), str(stopped.ulid), "sub_m2")
    subscribe(fake_payment, make_user("erin"), str(other_product.ulid), "sub_other")
    ban(owner)

    assert cancel() == 2
    assert sorted(fake_payment.canceled_ids) == ["sub_join", "sub_m1", "sub_m2", "sub_plan"]
    assert fake_payment.refunds == []

    assert cancel() == 0
    assert len(fake_payment.canceled_ids) == 4


@pytest.mark.django_db
def test_ban_without_membership_keeps_other_contracts(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    _, product = open_membership(make_user("bob"))
    subscribe(fake_payment, make_user("alice"), str(product.ulid), "sub_m1")
    ban(make_user("dave"))

    assert cancel() == 0
    assert fake_payment.canceled_ids == []


@pytest.mark.django_db
def test_failed_cancel_is_retried(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    owner = make_user("bob")
    _, product = open_membership(owner)
    subscribe(fake_payment, make_user("alice"), str(product.ulid), "sub_m1")
    ban(owner)
    success = fake_payment.cancel_result
    fake_payment.cancel_result = CancelFailedData(error=CancelError.NETWORK_ERROR, message="timeout")

    assert cancel() == 0

    fake_payment.cancel_result = success
    assert cancel() == 1
    assert len(set(fake_payment.idempotency_keys)) == 1


@pytest.mark.django_db
def test_banned_channel_accepts_no_members(make_user: Callable[[str], User]) -> None:
    owner = make_user("bob")
    channel, _ = open_membership(owner)
    ban(owner)

    ret = create_membership_checkout(make_user("alice").id, channel.ulid, Locale.JA)

    assert ret.is_err
    assert isinstance(ret.err_value, ValidationError)
    assert ret.err_value.message == "error.membershipClosed"

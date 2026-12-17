import pytest
from collections.abc import Callable
from dataclasses import replace
from datetime import datetime, timezone
from myus.db.models.channel import Channel
from myus.db.models.payment import Subscription
from myus.db.models.product import Product, ProductItem, Price
from myus.db.models.user import User
from myus.domain.payment.provider.data import CancelFailedData
from myus.usecase.auth.core import withdraw_user
from myus.usecase.payment.subscription.convert import save_provider_subscription_data
from myus.usecase.payment.subscription.core import cancel_subscription
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import CancelError, ProductType, PriceType, PriceInterval, SubscriptionStatus
from myus.utils.enum.user import PlanName
from tests.conftest import PASSWORD
from tests.fakes import FakePayment, provider_subscription


def add_subscription(fake_payment: FakePayment, user: User, external_id: str, status: SubscriptionStatus, month: int) -> None:
    subscription = replace(provider_subscription(external_id, user.ulid, PlanName.PREMIUM, status), started_at=datetime(2026, month, 1, tzinfo=timezone.utc))
    fake_payment.subscriptions[external_id] = subscription
    ret = save_provider_subscription_data(subscription, datetime(2026, month, 1, tzinfo=timezone.utc))
    assert ret.is_ok, ret


def add_membership(fake_payment: FakePayment, user: User, seller: User, external_id: str, status: SubscriptionStatus) -> None:
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    product = Product.objects.create(owner=seller, type=ProductType.MEMBERSHIP, perks=[])
    ProductItem.objects.create(product=product, channel=channel)
    Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=500)
    subscription = replace(provider_subscription(external_id, user.ulid, str(product.ulid), status), started_at=datetime(2026, 9, 1, tzinfo=timezone.utc))
    fake_payment.subscriptions[external_id] = subscription
    ret = save_provider_subscription_data(subscription, datetime(2026, 9, 1, tzinfo=timezone.utc))
    assert ret.is_ok, ret


def withdraw(user: User, password: str = PASSWORD) -> str:
    ret = withdraw_user(user.id, password)
    assert ret.is_ok, ret
    message = ret.ok_value
    return message


def is_active(user: User) -> bool:
    user = User.objects.get(id=user.id)
    return user.is_active


@pytest.mark.django_db
def test_free_user_withdraws_without_cancel(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")

    assert withdraw(user) == ""

    assert fake_payment.canceled_ids == []
    assert not is_active(user)


@pytest.mark.django_db
def test_active_subscription_is_canceled_before_withdraw(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_1", SubscriptionStatus.ACTIVE, 9)

    assert withdraw(user) == ""

    assert fake_payment.canceled_ids == ["sub_1"]
    assert not is_active(user)
    assert Subscription.objects.get(external_id="sub_1").period_ends_at == datetime(2026, 11, 1, tzinfo=timezone.utc)


@pytest.mark.django_db
def test_cancel_failure_keeps_user_active(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_1", SubscriptionStatus.ACTIVE, 9)
    fake_payment.cancel_result = CancelFailedData(error=CancelError.NETWORK_ERROR, message="timeout")

    assert withdraw(user) == "error.cancelFailed"

    assert is_active(user)


@pytest.mark.django_db
def test_subscription_missing_on_stripe_still_withdraws(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_1", SubscriptionStatus.ACTIVE, 9)
    fake_payment.cancel_result = CancelFailedData(error=CancelError.NOT_FOUND, message="no such subscription")

    assert withdraw(user) == ""

    assert not is_active(user)


@pytest.mark.django_db
def test_wrong_password_does_not_cancel(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_1", SubscriptionStatus.ACTIVE, 9)

    assert withdraw(user, "wrong-password") == "error.passwordWrong"

    assert fake_payment.canceled_ids == []
    assert is_active(user)


@pytest.mark.django_db
def test_latest_cancelable_subscription_is_canceled(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_old", SubscriptionStatus.ACTIVE, 8)
    add_subscription(fake_payment, user, "sub_new", SubscriptionStatus.CANCELED, 10)
    add_subscription(fake_payment, user, "sub_due", SubscriptionStatus.PAST_DUE, 9)

    assert withdraw(user) == ""

    assert fake_payment.canceled_ids == ["sub_due"]


@pytest.mark.django_db
def test_scheduled_cancel_is_not_canceled_again(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_1", SubscriptionStatus.ACTIVE, 9)

    first_ret = cancel_subscription(user.id)
    second_ret = cancel_subscription(user.id)

    assert first_ret.is_ok
    assert second_ret.is_err
    assert fake_payment.canceled_ids == ["sub_1"]

    assert withdraw(user) == ""

    assert fake_payment.canceled_ids == ["sub_1"]
    assert not is_active(user)


@pytest.mark.django_db
def test_membership_is_canceled_before_withdraw(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_subscription(fake_payment, user, "sub_plan", SubscriptionStatus.ACTIVE, 9)
    add_membership(fake_payment, user, make_user("bob"), "sub_member", SubscriptionStatus.ACTIVE)

    assert withdraw(user) == ""

    assert sorted(fake_payment.canceled_ids) == ["sub_member", "sub_plan"]
    assert not is_active(user)


@pytest.mark.django_db
def test_membership_cancel_failure_keeps_user_active(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    user = make_user("alice")
    add_membership(fake_payment, user, make_user("bob"), "sub_member", SubscriptionStatus.ACTIVE)
    fake_payment.cancel_result = CancelFailedData(error=CancelError.NETWORK_ERROR, message="timeout")

    assert withdraw(user) == "error.cancelFailed"

    assert is_active(user)

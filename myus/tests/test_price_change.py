import pytest
from collections.abc import Callable
from datetime import datetime, timedelta, timezone
from django.core.mail import EmailMessage
from myus.db.models.payment import PriceNotice, Subscription
from myus.db.models.user import User
from myus.usecase.payment.subscription.core import apply_price_changes, notify_price_changes
from tests.fakes import FakePayment
from tests.membership import open_membership, join, change_price


def notify(days_ago: int) -> None:
    ret = notify_price_changes()
    assert ret.is_ok, ret
    PriceNotice.objects.update(notified_at=datetime.now(timezone.utc) - timedelta(days=days_ago))


@pytest.mark.django_db
def test_raise_is_applied_after_notice_days(make_user: Callable[[str], User], fake_payment: FakePayment, mailoutbox: list[EmailMessage]) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)
    new_price = change_price(product, 600)
    notify(31)

    ret = apply_price_changes()

    assert ret.is_ok and ret.ok_value == 1
    assert Subscription.objects.get(external_id="sub_m1").price_id == new_price.id
    assert fake_payment.subscriptions["sub_m1"].price_external_id == f"price_{new_price.ulid}"


@pytest.mark.django_db
def test_raise_waits_for_notice_days(make_user: Callable[[str], User], fake_payment: FakePayment, mailoutbox: list[EmailMessage]) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)
    old_price_id = Subscription.objects.get(external_id="sub_m1").price_id
    change_price(product, 600)
    notify(10)

    ret = apply_price_changes()

    assert ret.is_ok and ret.ok_value == 0
    assert Subscription.objects.get(external_id="sub_m1").price_id == old_price_id


@pytest.mark.django_db
def test_cut_is_applied_after_notice(make_user: Callable[[str], User], fake_payment: FakePayment, mailoutbox: list[EmailMessage]) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)
    new_price = change_price(product, 400)
    notify(0)

    ret = apply_price_changes()

    assert ret.is_ok and ret.ok_value == 1
    assert Subscription.objects.get(external_id="sub_m1").price_id == new_price.id


@pytest.mark.django_db
def test_change_without_notice_is_not_applied(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    product = open_membership(make_user("bob"), 500)
    join(fake_payment, make_user("alice"), product)
    change_price(product, 400)

    ret = apply_price_changes()

    assert ret.is_ok and ret.ok_value == 0

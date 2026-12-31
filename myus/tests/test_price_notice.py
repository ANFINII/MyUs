import pytest
from collections.abc import Callable
from django.core.mail import EmailMessage
from myus.db.models.notification import Notification
from myus.db.models.payment import PriceNotice
from myus.db.models.user import User
from myus.usecase.payment.subscription.core import notify_price_changes
from myus.utils.enum.notification import NotificationObjectType, NotificationType
from tests.fakes import FakePayment
from tests.membership import open_membership, join, change_price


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

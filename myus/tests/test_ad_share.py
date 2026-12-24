import pytest
from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone
from django.core.management import call_command
from django.core.management.base import CommandError
from myus.db.models.advertise import Advertise, AdvertiseShare, AdvertiseShareChannel
from myus.db.models.analytics import Analytics, AnalyticsDaily
from myus.db.models.channel import Channel
from myus.db.models.log import AdvertiseLog
from myus.db.models.payment import PaymentEvent, PaymentLedgerEntry, PaymentSeller
from myus.db.models.user import User, UserPlan
from myus.usecase.payment.ad_share import convert, core
from myus.usecase.payment.ad_share.core import close_ad_shares, get_ad_shares, start_ad_share_channels, transfer_ad_shares
from myus.usecase.payment.event.core import process_payment_events
from myus.usecase.payment.ledger.core import export_ledger, reproject_ledgers
from myus.usecase.payment.seller.core import get_seller, onboard_seller
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider
from tests.fakes import FakePayment


JST = timezone(timedelta(hours=9))
STARTED_AT = datetime(2026, 9, 10, tzinfo=JST)


def open_channel(owner: User, is_enabled: bool = True) -> Analytics:
    channel = Channel.objects.create(owner=owner, name="channel", is_default=True)
    AdvertiseShareChannel.objects.create(channel=channel, started_at=STARTED_AT)
    PaymentSeller.objects.create(user=owner, external_id=f"acct_{owner.username}", provider=PaymentProvider.STRIPE, is_enabled=is_enabled)
    return Analytics.objects.create(owner=owner, channel=channel, object_type="Video", object_id=owner.id, published_at=STARTED_AT)


def add_log(analytics: Analytics, amount: int, created_at: datetime) -> None:
    ad = Advertise.objects.create(author=analytics.owner, title="ad", url="https://example.com", content="", type="All", format="Video", status="Active", currency="JPY", price=amount, weeks=1, impression=0, is_published=True, regions=[])
    AdvertiseLog.objects.create(advertise=ad, analytics=analytics, type="Play", source="Video", ip_address="127.0.0.1", amount=amount, created_at=created_at)


def run(month: date) -> tuple[int, int]:
    close_ret = close_ad_shares(month)
    assert close_ret.is_ok, close_ret
    ret = transfer_ad_shares()
    assert ret.is_ok, ret
    return ret.ok_value.transferred_count, ret.ok_value.waiting_count


@pytest.mark.django_db
def test_only_logs_after_start_and_in_japan_month_are_shared(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    analytics = open_channel(make_user("bob"))
    add_log(analytics, 5000, STARTED_AT - timedelta(seconds=1))
    add_log(analytics, 2001, STARTED_AT)
    add_log(analytics, 1000, datetime(2026, 9, 30, 23, 59, 59, tzinfo=JST))
    add_log(analytics, 7000, datetime(2026, 10, 1, tzinfo=JST))

    assert run(date(2026, 9, 1)) == (1, 0)

    share = AdvertiseShare.objects.get()
    assert (share.month, share.amount, share.transfer_amount) == ("2026-09", 2100, 2100)
    assert [t.amount for t in fake_payment.transfers.values()] == [2100]


@pytest.mark.django_db
def test_stopped_channel_is_not_shared(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    AdvertiseShareChannel.objects.update(started_at=None)

    assert run(date(2026, 9, 1)) == (0, 0)
    assert AdvertiseShare.objects.count() == 0


@pytest.mark.django_db
def test_small_amount_is_carried_over_until_minimum(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    analytics = open_channel(make_user("bob"))
    add_log(analytics, 1428, datetime(2026, 9, 20, tzinfo=JST))
    add_log(analytics, 2, datetime(2026, 10, 20, tzinfo=JST))

    assert run(date(2026, 9, 1)) == (0, 0)
    assert run(date(2026, 10, 1)) == (1, 0)
    assert [t.amount for t in fake_payment.transfers.values()] == [1000]


@pytest.mark.django_db
def test_same_month_is_transferred_once(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))

    assert run(date(2026, 9, 1)) == (1, 0)
    assert run(date(2026, 9, 1)) == (0, 0)
    assert AdvertiseShare.objects.count() == 1
    assert PaymentEvent.objects.count() == 1


@pytest.mark.django_db
def test_failed_transfer_is_retried(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    fake_payment.is_transfer_failed = True
    assert run(date(2026, 9, 1)) == (0, 1)
    assert PaymentEvent.objects.count() == 0

    fake_payment.is_transfer_failed = False
    assert run(date(2026, 10, 1)) == (1, 0)
    assert [t.amount for t in fake_payment.transfers.values()] == [1400]


@pytest.mark.django_db
def test_rerun_after_save_failure_keeps_one_transfer(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    with monkeypatch.context() as patch:
        patch.setattr(convert, "save_payment_event_data", lambda event: Result.err(FatalError("db down")))
        assert run(date(2026, 9, 1)) == (0, 1)

    assert AdvertiseShare.objects.get().transferred_at is None
    assert run(date(2026, 9, 1)) == (1, 0)
    assert len(fake_payment.transfers) == 1


@pytest.mark.django_db
def test_banned_and_not_enabled_users_are_not_transferred(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    banned = make_user("bob")
    add_log(open_channel(banned), 2000, datetime(2026, 9, 20, tzinfo=JST))
    add_log(open_channel(make_user("alice"), is_enabled=False), 2000, datetime(2026, 9, 20, tzinfo=JST))
    User.objects.filter(id=banned.id).update(banned_at=datetime(2026, 9, 25, tzinfo=JST))

    assert run(date(2026, 9, 1)) == (0, 0)
    share = AdvertiseShare.objects.get()
    assert (share.user.username, share.amount, share.transfer_amount) == ("alice", 1400, 0)

    PaymentSeller.objects.update(is_enabled=True)
    assert run(date(2026, 10, 1)) == (1, 0)
    assert [t.amount for t in fake_payment.transfers.values()] == [1400]


@pytest.mark.django_db
def test_withdrawn_user_is_transferred(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    owner = make_user("bob")
    add_log(open_channel(owner), 2000, datetime(2026, 9, 20, tzinfo=JST))
    User.objects.filter(id=owner.id).update(is_active=False)

    assert run(date(2026, 9, 1)) == (1, 0)


@pytest.mark.django_db
def test_transfer_is_recorded_in_ledger(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    run(date(2026, 9, 1))
    ret = process_payment_events(limit=10)
    assert ret.is_ok, ret
    assert PaymentEvent.objects.get().last_error == ""

    def check() -> None:
        entry = PaymentLedgerEntry.objects.get()
        assert (entry.entry_type, entry.amount, entry.tax_amount, entry.transaction_id) == (LedgerEntryType.AD_SHARE, -1400, 0, None)

    check()
    rows_ret = export_ledger(datetime(2027, 1, 1, tzinfo=JST), datetime(2028, 1, 1, tzinfo=JST))
    assert rows_ret.is_ok, rows_ret
    assert [(r.entry_type, r.provider, r.amount) for r in rows_ret.ok_value] == [(LedgerEntryType.AD_SHARE, PaymentProvider.STRIPE, -1400)]

    reproject_ret = reproject_ledgers()
    assert reproject_ret.is_ok, reproject_ret
    check()


@pytest.mark.django_db
def test_month_must_be_ended_and_dry_run_sends_nothing(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    today = datetime.now(JST).date()
    with pytest.raises(CommandError):
        call_command("transfer_ad_shares", "--month", f"{today:%Y-%m}")

    call_command("transfer_ad_shares", "--month", "2026-09", "--dry-run")

    share = get_ad_shares(date(2026, 9, 1)).ok_value[0]
    assert (share.author.nickname, share.transfer_amount) == ("bob", 1400)
    assert AdvertiseShare.objects.count() == 0 and len(fake_payment.transfers) == 0


@pytest.mark.django_db
@pytest.mark.parametrize("day, count", [(9, 0), (10, 1)])
def test_last_month_is_transferred_from_tenth(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch, day: int, count: int) -> None:
    add_log(open_channel(make_user("bob")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    monkeypatch.setattr(core, "localdate", lambda: date(2026, 10, day))

    call_command("transfer_ad_shares", "--once")
    call_command("transfer_ad_shares", "--once")

    assert [t.amount for t in fake_payment.transfers.values()] == [1400] * count


def open_seller(owner: User) -> None:
    PaymentSeller.objects.create(user=owner, external_id=f"acct_{owner.username}", provider=PaymentProvider.STRIPE, is_enabled=True)


def add_views(owner: User, subscriber_count: int, view_count: int, days_ago: int) -> Channel:
    channel = Channel.objects.create(owner=owner, name="channel", subscriber_count=subscriber_count, is_default=True)
    for object_type, count in (("Video", view_count - 1), ("Blog", 1), ("Channel", 9000)):
        analytics = Analytics.objects.create(owner=owner, channel=channel, object_type=object_type, object_id=owner.id, published_at=STARTED_AT)
        AnalyticsDaily.objects.create(analytics=analytics, metric="View", position=0, count=count, counted_on=datetime.now(JST).date() - timedelta(days=days_ago))
    return channel


@pytest.mark.django_db
def test_only_channels_meeting_conditions_are_started(make_user: Callable[[str], User]) -> None:
    channel = add_views(make_user("bob"), 100, 5000, 89)
    add_views(make_user("few_subscribers"), 99, 5000, 0)
    add_views(make_user("few_views"), 100, 4999, 0)
    add_views(make_user("old_views"), 100, 5000, 90)
    banned = make_user("banned")
    add_views(banned, 100, 5000, 0)
    User.objects.filter(id=banned.id).update(banned_at=datetime.now(JST))
    for user in User.objects.all():
        open_seller(user)
    add_views(make_user("no_seller"), 100, 5000, 0)

    ret = start_ad_share_channels()

    assert ret.is_ok and ret.ok_value == 1, ret
    assert AdvertiseShareChannel.objects.get().channel_id == channel.id


@pytest.mark.django_db
def test_stopped_channel_is_not_started_again(make_user: Callable[[str], User]) -> None:
    bob = make_user("bob")
    add_views(bob, 100, 5000, 0)
    open_seller(bob)
    assert start_ad_share_channels().ok_value == 1
    AdvertiseShareChannel.objects.update(started_at=None)

    assert start_ad_share_channels().ok_value == 0
    assert AdvertiseShareChannel.objects.get().started_at is None


@pytest.mark.django_db
def test_share_starts_when_seller_is_registered(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    bob = make_user("bob")
    channel = add_views(bob, 100, 5000, 0)
    assert start_ad_share_channels().ok_value == 0
    assert get_seller(bob.id).ok_value.can_register

    assert onboard_seller(bob.id, Locale.JA).is_ok

    share_channel = AdvertiseShareChannel.objects.get()
    assert share_channel.channel_id == channel.id and share_channel.started_at is not None

    Channel.objects.update(subscriber_count=0)
    assert onboard_seller(bob.id, Locale.JA).is_ok
    assert AdvertiseShareChannel.objects.get().started_at == share_channel.started_at


@pytest.mark.django_db
def test_seller_needs_conditions_or_plan(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    bob = make_user("bob")
    add_views(bob, 99, 5000, 0)

    ret = onboard_seller(bob.id, Locale.JA)
    assert ret.is_err and ret.err_value.message == "error.sellerConditionRequired"
    assert not get_seller(bob.id).ok_value.can_register and PaymentSeller.objects.count() == 0

    UserPlan.objects.filter(user=bob).update(plan="Standard")
    assert get_seller(bob.id).ok_value.can_register
    assert onboard_seller(bob.id, Locale.JA).is_ok
    assert PaymentSeller.objects.count() == 1 and AdvertiseShareChannel.objects.count() == 0

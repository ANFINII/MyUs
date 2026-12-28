import pytest
from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone
from django.contrib.admin import AdminSite
from django.contrib.messages.storage.session import SessionStorage
from django.core.management import call_command
from django.core.management.base import CommandError
from django.http import HttpRequest
from myus.db.admin import AdvertiseShareChannelAdmin
from myus.db.models.advertise import Advertise, AdvertiseShare, AdvertiseShareChannel
from myus.db.models.analytics import Analytics, AnalyticsDaily
from myus.db.models.channel import Channel
from myus.db.models.log import AdvertiseLog
from myus.db.models.payment import PaymentEvent, PaymentLedgerEntry, PaymentSeller
from myus.db.models.user import User
from myus.usecase.payment.ad_share import convert, core
from myus.usecase.payment.ad_share.core import close_ad_shares, enable_ad_share_channel, get_ad_share_channel, get_ad_share_works, get_ad_shares, get_monthly_ad_shares, transfer_ad_shares
from myus.usecase.payment.event.core import process_payment_events
from myus.usecase.payment.ledger.core import export_ledger, reproject_ledgers
from myus.usecase.payment.seller.core import get_seller, onboard_seller
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.advertise import AdShareStatus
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
    ad = Advertise.objects.create(author=analytics.owner, title="ad", url="https://example.com", content="", type="All", format="Video", gender="All", status="Active", currency="JPY", price=amount, weeks=1, impression=0, is_published=True, regions=[], ages=[])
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

    share = get_monthly_ad_shares(date(2026, 9, 1)).ok_value[0]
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


def admin_request() -> HttpRequest:
    request = HttpRequest()
    setattr(request, "session", {})
    setattr(request, "_messages", SessionStorage(request))
    return request


def add_views(owner: User, subscriber_count: int, view_count: int, days_ago: int) -> Channel:
    channel = Channel.objects.create(owner=owner, name="channel", subscriber_count=subscriber_count, is_default=True)
    for object_type, count in (("Video", view_count - 1), ("Blog", 1), ("Channel", 9000)):
        analytics = Analytics.objects.create(owner=owner, channel=channel, object_type=object_type, object_id=owner.id, published_at=STARTED_AT)
        AnalyticsDaily.objects.create(analytics=analytics, metric="View", position=0, count=count, counted_on=datetime.now(JST).date() - timedelta(days=days_ago))
    return channel


@pytest.mark.django_db
@pytest.mark.parametrize("subscriber_count, view_count, days_ago, can_enable", [(100, 5000, 89, True), (99, 5000, 0, False), (100, 4999, 0, False), (100, 5000, 90, False)])
def test_channel_is_enabled_only_when_conditions_are_met(make_user: Callable[[str], User], subscriber_count: int, view_count: int, days_ago: int, can_enable: bool) -> None:
    bob = make_user("bob")
    channel = add_views(bob, subscriber_count, view_count, days_ago)
    open_seller(bob)
    assert get_ad_share_channel(bob.id, channel.ulid).ok_value.can_enable == can_enable

    ret = enable_ad_share_channel(bob.id, channel.ulid)

    assert ret.is_ok == can_enable
    assert AdvertiseShareChannel.objects.count() == int(can_enable)
    if ret.is_err:
        assert ret.err_value.message == "error.adShareConditionRequired"


@pytest.mark.django_db
def test_enabling_needs_owner_and_enabled_seller(make_user: Callable[[str], User]) -> None:
    bob = make_user("bob")
    alice = make_user("alice")
    channel = add_views(bob, 100, 5000, 0)
    open_seller(alice)

    assert enable_ad_share_channel(alice.id, channel.ulid).err_value.message == "error.forbidden"
    assert get_ad_share_channel(alice.id, channel.ulid).err_value.message == "error.forbidden"
    assert enable_ad_share_channel(bob.id, channel.ulid).err_value.message == "error.sellerNotEnabled"

    open_seller(bob)
    PaymentSeller.objects.filter(user=bob).update(is_enabled=False)
    assert enable_ad_share_channel(bob.id, channel.ulid).err_value.message == "error.sellerNotEnabled"
    assert AdvertiseShareChannel.objects.count() == 0


@pytest.mark.django_db
def test_enabled_channel_keeps_start_and_stopped_channel_is_not_enabled_again(make_user: Callable[[str], User]) -> None:
    bob = make_user("bob")
    channel = add_views(bob, 100, 5000, 0)
    open_seller(bob)
    assert enable_ad_share_channel(bob.id, channel.ulid).is_ok
    started_at = AdvertiseShareChannel.objects.get().started_at

    Channel.objects.update(subscriber_count=0)
    assert enable_ad_share_channel(bob.id, channel.ulid).is_ok
    assert get_ad_share_channel(bob.id, channel.ulid).ok_value.started_at == started_at

    Channel.objects.update(subscriber_count=100)
    AdvertiseShareChannelAdmin(AdvertiseShareChannel, AdminSite()).stop(admin_request(), AdvertiseShareChannel.objects.all())
    share_channel = get_ad_share_channel(bob.id, channel.ulid).ok_value
    assert share_channel.status == AdShareStatus.STOPPED and not share_channel.can_enable
    assert enable_ad_share_channel(bob.id, channel.ulid).err_value.message == "error.adShareStopped"

    AdvertiseShareChannelAdmin(AdvertiseShareChannel, AdminSite()).resume(admin_request(), AdvertiseShareChannel.objects.all())
    resumed = get_ad_share_channel(bob.id, channel.ulid).ok_value
    assert resumed.status == AdShareStatus.ENABLED
    assert resumed.started_at is not None and started_at is not None and resumed.started_at > started_at


@pytest.mark.django_db
def test_user_sees_only_own_shares_from_latest_month(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    bob = make_user("bob")
    analytics = open_channel(bob)
    add_log(analytics, 1000, datetime(2026, 9, 20, tzinfo=JST))
    add_log(analytics, 1000, datetime(2026, 10, 20, tzinfo=JST))
    add_log(open_channel(make_user("alice")), 2000, datetime(2026, 9, 20, tzinfo=JST))
    run(date(2026, 9, 1))
    run(date(2026, 10, 1))

    shares = [s for s in get_ad_shares(bob.id).ok_value if not s.is_estimated]

    assert [(s.month, s.amount, s.transfer_amount, s.transferred_at is not None) for s in shares] == [("2026-10", 700, 1400, True), ("2026-09", 700, 0, False)]


@pytest.mark.django_db
def test_unclosed_months_are_estimated(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    bob = make_user("bob")
    monkeypatch.setattr(convert, "localdate", lambda: date(2026, 10, 5))
    assert get_ad_shares(bob.id).ok_value == []

    analytics = open_channel(bob)
    add_log(open_channel(make_user("alice")), 9000, datetime(2026, 10, 2, tzinfo=JST))
    assert [(s.month, s.amount, s.is_estimated) for s in get_ad_shares(bob.id).ok_value] == [("2026-10", 0, True)]

    add_log(analytics, 5000, STARTED_AT - timedelta(seconds=1))
    add_log(analytics, 2000, datetime(2026, 9, 20, tzinfo=JST))
    add_log(analytics, 601, datetime(2026, 10, 1, tzinfo=JST))
    assert [(s.month, s.amount, s.transfer_amount, s.is_estimated) for s in get_ad_shares(bob.id).ok_value] == [("2026-10", 420, 0, True), ("2026-09", 1400, 0, True)]
    assert AdvertiseShare.objects.count() == 0

    run(date(2026, 9, 1))
    assert [(s.month, s.amount, s.transfer_amount, s.is_estimated) for s in get_ad_shares(bob.id).ok_value] == [("2026-10", 420, 0, True), ("2026-09", 1400, 1400, False)]

    AdvertiseShareChannel.objects.update(started_at=None)
    assert [s.month for s in get_ad_shares(bob.id).ok_value] == ["2026-09"]


@pytest.mark.django_db
def test_work_shares_match_month_amount(make_user: Callable[[str], User]) -> None:
    bob = make_user("bob")
    video = open_channel(bob)
    blog = Analytics.objects.create(owner=bob, channel=video.channel, object_type="Blog", object_id=bob.id, published_at=STARTED_AT)
    add_log(open_channel(make_user("alice")), 9000, datetime(2026, 9, 20, tzinfo=JST))
    add_log(video, 5000, STARTED_AT - timedelta(seconds=1))
    add_log(video, 20, datetime(2026, 9, 20, tzinfo=JST))
    add_log(blog, 1000, datetime(2026, 9, 21, tzinfo=JST))
    add_log(blog, 0, datetime(2026, 9, 22, tzinfo=JST))
    add_log(video, 7000, datetime(2026, 10, 1, tzinfo=JST))

    works = get_ad_share_works(bob.id, date(2026, 9, 1)).ok_value

    assert [(w.media_type.value, w.play_count, w.click_count, w.amount) for w in works] == [("Blog", 1, 0, 700), ("Video", 1, 0, 14)]
    assert [s.amount for s in get_monthly_ad_shares(date(2026, 9, 1)).ok_value if s.author.nickname == "bob"] == [714]


@pytest.mark.django_db
def test_seller_is_registered_on_any_plan_without_conditions(make_user: Callable[[str], User], fake_payment: FakePayment) -> None:
    bob = make_user("bob")
    assert get_seller(bob.id).ok_value.can_register

    assert onboard_seller(bob.id, Locale.JA).is_ok

    assert PaymentSeller.objects.count() == 1 and AdvertiseShareChannel.objects.count() == 0

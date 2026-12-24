import pytest
import threading
from collections.abc import Callable
from dataclasses import replace
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from io import StringIO
from django.core import mail
from django.core.management import call_command
from django.db import connection
from myus.db.models.channel import Channel
from myus.db.models.advertise import Advertise
from myus.db.models.metadata import Category
from myus.db.models.media import Chat
from myus.db.models.payment import PaymentEvent, PaymentLedgerEntry, PaymentPayout, PaymentTransaction, Purchase, Subscription
from myus.db.models.product import Product, ProductItem, Price
from myus.db.models.user import User, UserPlan
from myus.domain.payment.event.data import AdvertisePaidContentData, BalanceData, PaymentEventContent, PaymentEventData, PaymentFailedContentData, PaymentPaidContentData, PayoutContentData, PurchasePaidContentData, RefundContentData
from myus.usecase.payment.event.convert import PAYMENT_EVENT_MAX_ATTEMPTS
from myus.usecase.payment.advertise.core import cancel_ad
from myus.usecase.payment.ledger.core import reproject_ledgers
from myus.usecase.payment.payout.core import reproject_payouts
from myus.usecase.payment.subscription.core import reproject_subscriptions
from myus.usecase.payment.transaction.core import reproject_transactions
from myus.usecase.payment.event.core import process_payment_events, receive_payment_event, requeue_payment_events
from myus.usecase.payment.ledger.core import export_ledger
from myus.utils.common.result import FatalError, Result, ValidationError
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat
from myus.utils.enum.i18n import Currency, Region
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider, PaymentStatus, PayoutStatus, ProductType, PriceType, PriceInterval, SubscriptionStatus, WebhookEventType
from myus.utils.enum.user import PlanName
from tests.fakes import FakePayment, provider_subscription


def receive(event_type: WebhookEventType, external_id: str, event_id: str, content: PaymentEventContent, occurred_at: datetime | None = None) -> Result[bool, FatalError]:
    return receive_payment_event(PaymentEventData(
        id=0,
        event_type=event_type,
        event_id=event_id,
        external_id=external_id,
        provider=PaymentProvider.STRIPE,
        payload="{}",
        last_error="",
        attempts=0,
        occurred_at=occurred_at or datetime.now(timezone.utc),
        processed_at=datetime.min.replace(tzinfo=timezone.utc),
        content=content,
    ))


def process() -> int:
    ret = process_payment_events(100)
    assert ret.is_ok, ret
    processed_count = ret.ok_value
    return processed_count


def send(event_type: WebhookEventType, external_id: str, event_id: str, content: PaymentEventContent, occurred_at: datetime | None = None) -> bool:
    ret = receive(event_type, external_id, event_id, content, occurred_at)
    assert ret.is_ok, ret
    is_received = ret.ok_value
    process()
    return is_received


def payment_event(event_id: str) -> PaymentEvent:
    event = PaymentEvent.objects.get(event_id=event_id)
    return event


def send_subscription(event_type: WebhookEventType, user: User, external_id: str, status: SubscriptionStatus, event_id: str, plan: str = PlanName.PREMIUM, occurred_at: datetime | None = None) -> bool:
    return send(event_type, external_id, event_id, provider_subscription(external_id, user.ulid, plan, status), occurred_at)


def balance(external_id: str, amount: int, fee: int, occurred_at: datetime = datetime(2026, 10, 1, tzinfo=timezone.utc)) -> BalanceData:
    return BalanceData(external_id=external_id, amount=amount, fee=fee, currency=Currency.JPY, occurred_at=occurred_at)


def paid(user: User, subscription_external_id: str = "sub_1") -> PaymentPaidContentData:
    return PaymentPaidContentData(
        customer_id="cus_test",
        user_ulid=user.ulid,
        subscription_external_id=subscription_external_id,
        receipt_number="INV-0001",
        balance=balance("txn_1", 1100, 40),
    )


def purchase_paid(user: User, product_code: str, price_ulid: str = "") -> PurchasePaidContentData:
    return PurchasePaidContentData(
        customer_id="cus_buyer",
        user_ulid=user.ulid,
        product_code=product_code,
        receipt_number="",
        balance=balance("txn_p1", 500, 40),
        transfer_balance=balance("txn_t1", -425, 0),
        price_ulid=price_ulid,
    )


def ad_paid(user: User, ad_ulid: str) -> AdvertisePaidContentData:
    return AdvertisePaidContentData(
        customer_id="cus_advertiser",
        user_ulid=user.ulid,
        advertise_ulid=ad_ulid,
        receipt_number="",
        balance=balance("txn_a1", 600, 40),
    )


def make_product(seller: User, product_type: ProductType) -> Product:
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    created = Product.objects.create(owner=seller, type=product_type)
    ProductItem.objects.create(product=created, channel=channel)
    Price.objects.create(product=created, type=PriceType.RECURRING if product_type == ProductType.MEMBERSHIP else PriceType.ONE_TIME, interval=PriceInterval.MONTH if product_type == ProductType.MEMBERSHIP else "", currency=Currency.JPY, amount=500)
    product = Product.objects.get(id=created.id)
    return product


def make_chat_product(seller: User, period: date | None) -> Product:
    channel = Channel.objects.create(owner=seller, name="channel", is_default=False)
    category = Category.objects.create(jp_name="その他", en_name="Other")
    chat = Chat.objects.create(channel=channel, category=category, title="チャット", content="チャット", ends_on=period, is_limited=False, is_published=True, published_at=datetime.now(timezone.utc))
    created = Product.objects.create(owner=seller, type=ProductType.CHAT)
    ProductItem.objects.create(product=created, chat=chat)
    Price.objects.create(product=created, type=PriceType.ONE_TIME, currency=Currency.JPY, amount=500)
    product = Product.objects.get(id=created.id)
    return product


def make_ad(author: User) -> Advertise:
    created = Advertise.objects.create(
        author=author,
        transaction=None,
        title="広告",
        url="https://example.com",
        content="広告",
        impression=0,
        type=AdType.ALL,
        status=AdStatus.PENDING,
        format=AdFormat.VIDEO,
        weeks=2,
        price=600,
        currency=Currency.JPY,
        regions=[Region.KANTO.value],
        is_published=True,
    )
    advertise = Advertise.objects.get(id=created.id)
    return advertise


def user_plan(user: User) -> UserPlan:
    return UserPlan.objects.get(user=user)


def transaction_status(external_id: str) -> str:
    transaction = PaymentTransaction.objects.get(external_id=external_id)
    return transaction.status


def ledger(entry_type: LedgerEntryType) -> list[tuple[str, int, int]]:
    return list(PaymentLedgerEntry.objects.filter(entry_type=entry_type).order_by("id").values_list("external_id", "amount", "tax_amount"))


@pytest.mark.django_db
def test_subscription_created_sets_paid_plan(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")

    plan = user_plan(user)
    assert plan.plan == PlanName.PREMIUM
    assert plan.is_paid
    subscription = Subscription.objects.get(external_id="sub_1")
    assert subscription.payment_customer.user_id == user.id
    assert subscription.payment_customer.external_id == "cus_test"
    assert subscription.status == SubscriptionStatus.ACTIVE


@pytest.mark.django_db
def test_cancel_keeps_plan_until_subscription_deleted(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")

    send_subscription(WebhookEventType.SUBSCRIPTION_UPDATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_2")
    assert user_plan(user).plan == PlanName.PREMIUM

    send_subscription(WebhookEventType.SUBSCRIPTION_CANCELED, user, "sub_1", SubscriptionStatus.CANCELED, "evt_3")

    plan = user_plan(user)
    assert plan.plan == PlanName.FREE
    assert not plan.is_paid
    assert Subscription.objects.get(external_id="sub_1").status == SubscriptionStatus.CANCELED
    assert Subscription.objects.count() == 1


@pytest.mark.django_db
def test_old_subscription_end_does_not_downgrade_new_plan(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_old", SubscriptionStatus.ACTIVE, "evt_1")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_new", SubscriptionStatus.ACTIVE, "evt_2", plan=PlanName.BASIC)

    send_subscription(WebhookEventType.SUBSCRIPTION_CANCELED, user, "sub_old", SubscriptionStatus.CANCELED, "evt_3")

    assert user_plan(user).plan == PlanName.BASIC


@pytest.mark.django_db
def test_older_subscription_event_is_not_applied(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_UPDATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_2", occurred_at=datetime(2026, 11, 2, tzinfo=timezone.utc))

    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.INCOMPLETE, "evt_1", occurred_at=datetime(2026, 11, 1, tzinfo=timezone.utc))

    subscription = Subscription.objects.get(external_id="sub_1")
    assert subscription.status == SubscriptionStatus.ACTIVE
    assert PaymentEvent.objects.count() == 2


@pytest.mark.django_db
def test_incomplete_subscription_does_not_change_plan(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.INCOMPLETE, "evt_1", plan=PlanName.ULTIMATE)

    assert user_plan(user).plan == PlanName.FREE
    assert Subscription.objects.get(external_id="sub_1").status == SubscriptionStatus.INCOMPLETE


@pytest.mark.django_db
def test_membership_subscription_does_not_change_plan(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    member = make_user("alice")
    product = make_product(seller, ProductType.MEMBERSHIP)

    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, member, "sub_m1", SubscriptionStatus.ACTIVE, "evt_1", plan=product.ulid)
    assert send_subscription(WebhookEventType.SUBSCRIPTION_CANCELED, member, "sub_m1", SubscriptionStatus.CANCELED, "evt_2", plan=product.ulid)

    plan = user_plan(member)
    assert plan.plan == PlanName.FREE
    assert not plan.is_paid
    subscription = Subscription.objects.get(external_id="sub_m1")
    assert subscription.price_id == Price.objects.get(product=product).id


@pytest.mark.django_db
def test_membership_does_not_end_paid_plan(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    member = make_user("alice")
    product = make_product(seller, ProductType.MEMBERSHIP)

    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, member, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")
    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, member, "sub_m1", SubscriptionStatus.ACTIVE, "evt_2", plan=product.ulid)
    assert send_subscription(WebhookEventType.SUBSCRIPTION_CANCELED, member, "sub_1", SubscriptionStatus.CANCELED, "evt_3")

    assert user_plan(member).plan == PlanName.FREE


@pytest.mark.django_db
def test_membership_payment_records_transfer(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    member = make_user("alice")
    product = make_product(seller, ProductType.MEMBERSHIP)
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, member, "sub_m1", SubscriptionStatus.ACTIVE, "evt_1", plan=product.ulid)

    assert send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_m1", "evt_2", replace(paid(member, "sub_m1"), transfer_balances=[balance("txn_t1", -935, 0)]))

    assert ledger(LedgerEntryType.SALE) == [("txn_1", 1100, 100)]
    assert [(e, a) for e, a, _ in ledger(LedgerEntryType.TRANSFER)] == [("txn_t1", -935)]


@pytest.mark.django_db
def test_subscription_without_user_is_skipped(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    assert send(WebhookEventType.SUBSCRIPTION_CREATED, "sub_1", "evt_1", provider_subscription("sub_1", "", PlanName.PREMIUM, SubscriptionStatus.ACTIVE))

    assert user_plan(user).plan == PlanName.FREE
    assert not Subscription.objects.filter(external_id="sub_1").exists()


@pytest.mark.django_db
def test_same_event_is_processed_once(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    assert send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_dup")
    assert not send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_dup")

    assert PaymentEvent.objects.filter(event_id="evt_dup").count() == 1
    assert Subscription.objects.count() == 1


@pytest.mark.django_db(transaction=True)
def test_same_event_arriving_at_once_is_processed_once(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    results: list[bool] = []

    def run() -> None:
        try:
            results.append(send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_at_once"))
        finally:
            connection.close()

    threads = [threading.Thread(target=run) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    assert sorted(results) == [False, False, False, True]
    assert PaymentEvent.objects.filter(event_id="evt_at_once").count() == 1


@pytest.mark.django_db
def test_payment_records_sale_and_fee(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")

    assert send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))

    transaction = PaymentTransaction.objects.get(external_id="pi_1")
    assert transaction.status == PaymentStatus.CAPTURED
    assert transaction.subscription is not None
    assert transaction.subscription.external_id == "sub_1"
    assert transaction.receipt_number == "INV-0001"
    assert transaction.tax_rate == 10
    assert ledger(LedgerEntryType.SALE) == [("txn_1", 1100, 100)]
    assert ledger(LedgerEntryType.FEE) == [("txn_1", -40, 0)]


@pytest.mark.django_db
def test_payment_before_subscription_is_retried(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    assert send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))

    assert not PaymentTransaction.objects.exists()
    assert payment_event("evt_2").attempts == 1
    assert payment_event("evt_2").last_error != ""

    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")
    assert process() == 1

    assert ledger(LedgerEntryType.SALE) == [("txn_1", 1100, 100)]
    assert payment_event("evt_2").last_error == ""
    assert PaymentEvent.objects.filter(processed_at=datetime.min.replace(tzinfo=timezone.utc)).count() == 0


@pytest.mark.django_db
def test_webhook_only_records_event(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")

    ret = receive(WebhookEventType.SUBSCRIPTION_CREATED, "sub_1", "evt_1", provider_subscription("sub_1", user.ulid, PlanName.PREMIUM, SubscriptionStatus.ACTIVE))

    assert ret.is_ok, ret
    assert PaymentEvent.objects.filter(event_id="evt_1").exists()
    assert not Subscription.objects.exists()
    assert process() == 1
    assert Subscription.objects.filter(external_id="sub_1").exists()
    assert process() == 0


@pytest.mark.django_db
def test_event_is_given_up_and_requeued(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    receive(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))
    PaymentEvent.objects.filter(event_id="evt_2").update(attempts=PAYMENT_EVENT_MAX_ATTEMPTS - 1)

    process()
    assert payment_event("evt_2").attempts == PAYMENT_EVENT_MAX_ATTEMPTS
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")
    assert not PaymentTransaction.objects.exists()

    ret = requeue_payment_events()

    assert ret.is_ok, ret
    assert ret.ok_value == 1
    assert process() == 1
    assert ledger(LedgerEntryType.SALE) == [("txn_1", 1100, 100)]


@pytest.mark.django_db
def test_partial_refunds_are_recorded_once_each(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")
    send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))

    assert send(WebhookEventType.REFUND_ISSUED, "pi_1", "evt_3", RefundContentData(balances=[balance("txn_r1", -550, 0)]))
    assert send(WebhookEventType.REFUND_ISSUED, "pi_1", "evt_4", RefundContentData(balances=[balance("txn_r1", -550, 0), balance("txn_r2", -330, 0)]))

    assert ledger(LedgerEntryType.REFUND) == [("txn_r1", -550, -50), ("txn_r2", -330, -30)]
    assert transaction_status("pi_1") == PaymentStatus.REFUNDED


@pytest.mark.django_db
def test_payout_links_ledger_entries(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")
    send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))
    content = PayoutContentData(amount=1060, currency=Currency.JPY, status=PayoutStatus.PAID, arrives_at=datetime(2026, 10, 8, tzinfo=timezone.utc), balance_external_ids=["txn_1"])

    assert send(WebhookEventType.PAYOUT_PAID, "po_1", "evt_3", content)

    payout = PaymentPayout.objects.get(external_id="po_1")
    assert payout.amount == 1060
    assert payout.status == PayoutStatus.PAID
    assert PaymentLedgerEntry.objects.filter(payout=payout).count() == 2
    assert PaymentLedgerEntry.objects.get(entry_type=LedgerEntryType.SALE).amount == 1100


@pytest.mark.django_db
def test_late_failed_does_not_overwrite_captured(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")

    assert send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user))
    assert send(WebhookEventType.PAYMENT_FAILED, "pi_1", "evt_3", PaymentFailedContentData(user_ulid="", subscription_external_id="", attempt_count=2))
    assert transaction_status("pi_1") == PaymentStatus.CAPTURED

    assert send(WebhookEventType.REFUND_ISSUED, "pi_1", "evt_4", RefundContentData(balances=[balance("txn_r1", -1100, 0)]))
    assert send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_5", paid(user))
    assert transaction_status("pi_1") == PaymentStatus.REFUNDED
    assert ledger(LedgerEntryType.SALE) == [("txn_1", 1100, 100)]


@pytest.mark.django_db
def test_failed_mail_only_for_first_attempt(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1")

    assert send(WebhookEventType.PAYMENT_FAILED, "pi_1", "evt_2", PaymentFailedContentData(user_ulid=user.ulid, subscription_external_id="sub_1", attempt_count=2))
    assert len(mail.outbox) == 0

    assert send(WebhookEventType.PAYMENT_FAILED, "pi_2", "evt_3", PaymentFailedContentData(user_ulid=user.ulid, subscription_external_id="sub_1", attempt_count=1))
    assert len(mail.outbox) == 1
    assert mail.outbox[0].to == [user.email]
    assert "お支払いに失敗しました" in mail.outbox[0].subject or "payment failed" in mail.outbox[0].subject


def record_all(user: User) -> None:
    send_subscription(WebhookEventType.SUBSCRIPTION_CREATED, user, "sub_1", SubscriptionStatus.ACTIVE, "evt_1", occurred_at=datetime(2026, 10, 1, tzinfo=timezone.utc))
    send(WebhookEventType.PAYMENT_SUCCEEDED, "pi_1", "evt_2", paid(user), datetime(2026, 10, 1, 1, tzinfo=timezone.utc))
    send(WebhookEventType.REFUND_ISSUED, "pi_1", "evt_3", RefundContentData(balances=[balance("txn_r1", -550, 0, datetime(2026, 10, 2, tzinfo=timezone.utc))]), datetime(2026, 10, 2, tzinfo=timezone.utc))
    content = PayoutContentData(amount=1060, currency=Currency.JPY, status=PayoutStatus.PAID, arrives_at=datetime(2026, 10, 8, tzinfo=timezone.utc), balance_external_ids=["txn_1"])
    send(WebhookEventType.PAYOUT_PAID, "po_1", "evt_4", content, datetime(2026, 10, 8, tzinfo=timezone.utc))


def ledger_snapshot() -> list[tuple[str, str, int, int, str | None]]:
    return list(PaymentLedgerEntry.objects.order_by("external_id", "entry_type").values_list("external_id", "entry_type", "amount", "tax_amount", "payout__external_id"))


@pytest.mark.django_db
def test_reproject_rebuilds_same_ledger(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    record_all(user)
    before = ledger_snapshot()

    for ret in [reproject_subscriptions(), reproject_transactions(), reproject_payouts(), reproject_ledgers()]:
        assert ret.is_ok, ret

    assert ledger_snapshot() == before
    assert transaction_status("pi_1") == PaymentStatus.REFUNDED
    assert Subscription.objects.get(external_id="sub_1").status == SubscriptionStatus.ACTIVE
    assert user_plan(user).plan == PlanName.PREMIUM


@pytest.mark.django_db
def test_export_ledger_returns_entries_in_period(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    record_all(user)

    ret = export_ledger(datetime(2026, 10, 1, tzinfo=timezone.utc), datetime(2026, 10, 2, tzinfo=timezone.utc))

    assert ret.is_ok, ret
    rows = ret.ok_value
    assert [(r.entry_type, r.amount, r.tax_amount, r.payout_external_id) for r in rows] == [
        (LedgerEntryType.SALE, 1100, 100, "po_1"),
        (LedgerEntryType.FEE, -40, 0, "po_1"),
    ]
    assert rows[0].receipt_number == "INV-0001"
    assert rows[0].transaction_external_id == "pi_1"


@pytest.mark.django_db
def test_export_ledger_command_writes_csv_in_japan_time(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    record_all(user)
    out = StringIO()

    call_command("export_ledger", "--from", "2026-10-02", "--to", "2026-10-02", stdout=out)

    lines = out.getvalue().splitlines()
    assert lines[0] == "日時,決済会社,種類,金額,消費税額,通貨,取引ID,請求書番号,入金ID,入金日"
    assert lines[1:] == ["2026-10-02 09:00:00,Stripe,Refund,-550,-50,JPY,pi_1,INV-0001,,"]


@pytest.mark.django_db
@pytest.mark.parametrize("product_type", [t for t in ProductType if t != ProductType.PLAN])
def test_purchase_is_recorded_by_product_ulid(make_user: Callable[[str], User], product_type: ProductType) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_product(seller, product_type)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid))

    price = Price.objects.get(product=product)
    assert list(Purchase.objects.values_list("user_id", "product_id", "price_id")) == [(buyer.id, product.id, price.id)]
    assert ledger(LedgerEntryType.SALE) == [("txn_p1", 500, 45)]


@pytest.mark.django_db
def test_purchase_records_paid_price(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_product(seller, ProductType.BLOG)
    paid_price = Price.objects.get(product=product)
    Price.objects.filter(product=product).update(is_active=False)
    Price.objects.create(product=product, type=PriceType.ONE_TIME, currency=Currency.JPY, amount=800)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid, paid_price.ulid))

    assert list(Purchase.objects.values_list("price_id", flat=True)) == [paid_price.id]


@pytest.mark.django_db
def test_chat_purchase_expires_at_end_of_period(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_chat_product(seller, date(2026, 10, 20))

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid))

    purchase = Purchase.objects.get(product=product)
    assert purchase.expires_at == datetime(2026, 10, 21, tzinfo=ZoneInfo("Asia/Tokyo"))


@pytest.mark.django_db
def test_chat_purchase_without_period_expires_in_30_days(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_chat_product(seller, None)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid))

    purchase = Purchase.objects.get(product=product)
    assert purchase.expires_at == datetime(2026, 10, 1, tzinfo=timezone.utc) + timedelta(days=30)


@pytest.mark.django_db
def test_purchase_of_other_product_does_not_expire(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_product(seller, ProductType.BLOG)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid))

    purchase = Purchase.objects.get(product=product)
    assert purchase.expires_at is None


@pytest.mark.django_db
def test_purchase_of_unknown_product_is_not_recorded(make_user: Callable[[str], User]) -> None:
    buyer = make_user("alice")

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, "01UNKNOWNPRODUCT0000000000"))

    assert not Purchase.objects.exists()
    assert payment_event("evt_1").last_error == ""


@pytest.mark.django_db
def test_refund_deletes_purchase(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    product = make_product(seller, ProductType.BLOG)
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, product.ulid))

    assert send(WebhookEventType.REFUND_ISSUED, "pi_p1", "evt_2", RefundContentData(balances=[balance("txn_r1", -500, 0)]))

    assert not Purchase.objects.exists()
    assert transaction_status("pi_p1") == PaymentStatus.REFUNDED


@pytest.mark.django_db
def test_reproject_keeps_purchase_and_refund(make_user: Callable[[str], User]) -> None:
    seller = make_user("bob")
    buyer = make_user("alice")
    chat = make_product(seller, ProductType.CHAT)
    blog = make_product(seller, ProductType.BLOG)
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p1", "evt_1", purchase_paid(buyer, chat.ulid))
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_p2", "evt_2", purchase_paid(buyer, blog.ulid))
    send(WebhookEventType.REFUND_ISSUED, "pi_p2", "evt_3", RefundContentData(balances=[balance("txn_r1", -500, 0)]))
    before = list(Purchase.objects.values_list("product_id", "price_id", "expires_at"))
    Purchase.objects.all().delete()

    ret = reproject_transactions()

    assert ret.is_ok, ret
    assert list(Purchase.objects.values_list("product_id", "price_id", "expires_at")) == before
    assert len(before) == 1


@pytest.mark.django_db
def test_ad_payment_starts_period(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    advertise = make_ad(user)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_a1", "evt_1", ad_paid(user, advertise.ulid))

    advertise.refresh_from_db()
    assert advertise.status == AdStatus.ACTIVE
    assert advertise.ends_on == date(2026, 10, 14)
    assert ledger(LedgerEntryType.SALE) == [("txn_a1", 600, 54)]
    assert transaction_status("pi_a1") == PaymentStatus.CAPTURED


@pytest.mark.django_db
def test_ad_payment_of_other_user_is_not_applied(make_user: Callable[[str], User]) -> None:
    owner = make_user("bob")
    user = make_user("alice")
    advertise = make_ad(owner)

    assert send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_a1", "evt_1", ad_paid(user, advertise.ulid))

    advertise.refresh_from_db()
    assert advertise.status == AdStatus.PENDING
    assert payment_event("evt_1").last_error == ""


@pytest.mark.django_db
def test_ad_cancel_refunds_unused_days(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    user = make_user("alice")
    advertise = make_ad(user)
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_a1", "evt_1", ad_paid(user, advertise.ulid))
    monkeypatch.setattr("myus.usecase.payment.advertise.core.localdate", lambda: date(2026, 10, 2))

    ret = cancel_ad(user.id, advertise.ulid)

    assert ret.is_ok, ret
    advertise.refresh_from_db()
    assert advertise.status == AdStatus.CANCELED
    assert fake_payment.refunds == [("pi_a1", 514)]
    assert fake_payment.idempotency_keys == [f"advertise-cancel-{advertise.ulid}"]


@pytest.mark.django_db
def test_ad_cancel_refunds_only_unused_budget(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    user = make_user("alice")
    advertise = make_ad(user)
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_a1", "evt_1", ad_paid(user, advertise.ulid))
    Advertise.objects.filter(id=advertise.id).update(play_amount=400, click_amount=100)
    monkeypatch.setattr("myus.usecase.payment.advertise.core.localdate", lambda: date(2026, 10, 2))

    ret = cancel_ad(user.id, advertise.ulid)

    assert ret.is_ok, ret
    assert fake_payment.refunds == [("pi_a1", 100)]


@pytest.mark.django_db
def test_ad_cancel_after_three_days_is_rejected(make_user: Callable[[str], User], fake_payment: FakePayment, monkeypatch: pytest.MonkeyPatch) -> None:
    user = make_user("alice")
    advertise = make_ad(user)
    send(WebhookEventType.PURCHASE_SUCCEEDED, "pi_a1", "evt_1", ad_paid(user, advertise.ulid))
    monkeypatch.setattr("myus.usecase.payment.advertise.core.localdate", lambda: date(2026, 10, 4))

    ret = cancel_ad(user.id, advertise.ulid)

    assert ret.is_err
    assert isinstance(ret.err_value, ValidationError)
    advertise.refresh_from_db()
    assert advertise.status == AdStatus.ACTIVE
    assert fake_payment.refunds == []

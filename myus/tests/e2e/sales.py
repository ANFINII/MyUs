import sys
from datetime import datetime
from django.utils import timezone
from myus.db.models.analytics import AnalyticsDaily
from myus.db.models.channel import Channel
from myus.db.models.payment import PaymentCustomer, PaymentEvent, PaymentLedgerEntry, PaymentTransaction
from myus.db.models.user import User, UserProfile
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.i18n import Country, Currency
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider, PaymentStatus, WebhookEventType
from tests.e2e.advertise import build_work
from tests.e2e.plan import check_database


def set_country(username: str, country: str) -> None:
    check_database()
    UserProfile.objects.filter(user__username=username).update(country=Country(country))


def set_channel_stats(username: str, subscriber: int, view: int) -> None:
    check_database()
    channel = Channel.objects.get(owner__username=username, is_default=True)
    channel.subscriber_count = subscriber
    channel.save()
    AnalyticsDaily.objects.create(analytics=build_work(channel, "e2e作品 閲覧"), metric=AnalyticsMetric.VIEW, source="", position=0, count=view, counted_on=timezone.localdate())


def build_sale(seller: User, customer: PaymentCustomer, key: str, amount: int, earning: int, occurred_at: datetime) -> None:
    transaction = PaymentTransaction.objects.create(payment_customer=customer, seller=seller, external_id=f"pi_{key}", status=PaymentStatus.CAPTURED, currency=Currency.JPY, tax_rate=10, paid_at=occurred_at)
    event = PaymentEvent.objects.create(event_type=next(iter(WebhookEventType)), event_id=f"evt_{key}", external_id=f"pi_{key}", provider=PaymentProvider.STRIPE, occurred_at=occurred_at)
    for entry_type, value in [(LedgerEntryType.SALE, amount), (LedgerEntryType.TRANSFER, -earning)]:
        PaymentLedgerEntry.objects.create(transaction=transaction, event=event, external_id=f"txn_{key}", entry_type=entry_type, amount=value, tax_amount=0, occurred_at=occurred_at)


def seed_sales(seller_name: str, buyer_name: str) -> None:
    check_database()
    seller = User.objects.get(username=seller_name)
    buyer = User.objects.get(username=buyer_name)
    customer = PaymentCustomer.objects.create(user=buyer, provider=PaymentProvider.STRIPE, external_id=f"cus_{buyer_name}")
    year = timezone.localdate().year
    build_sale(seller, customer, f"{seller_name}_now", 1000, 830, timezone.make_aware(datetime(year, 1, 1, 12, 0)))
    build_sale(seller, customer, f"{seller_name}_last", 2000, 1660, timezone.make_aware(datetime(year - 1, 6, 15, 9, 30)))
    sys.stdout.write(f"{year}\n")

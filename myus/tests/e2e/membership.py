from datetime import datetime, timedelta, timezone
from django.db import models
from myus.db.models.channel import Channel
from myus.db.models.media import Audio, Blog, Comic, Picture, Video
from myus.db.models.product import Product
from myus.db.models.user import User
from myus.domain.payment.data import MoneyData
from myus.domain.payment.event.data import ProviderSubscriptionData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, ProductType, SubscriptionStatus, WebhookEventType
from myus.utils.enum.user import PlanName
from tests.e2e.plan import check_database, set_plan
from tests.e2e.purchase import send_event
from tests.e2e.seller import main as make_seller


MEDIA_MODELS: dict[str, type[models.Model]] = {"video": Video, "audio": Audio, "blog": Blog, "comic": Comic, "picture": Picture}


def setup_owner(username: str, subscriber: int) -> None:
    check_database()
    make_seller(username)
    set_plan(username, PlanName.PREMIUM)
    Channel.objects.filter(owner__username=username, is_default=True).update(subscriber_count=subscriber)


def set_subscription(username: str, channel_ulid: str, key: str, event_type: WebhookEventType, status: SubscriptionStatus, is_canceled: bool, days: int) -> None:
    check_database()
    user = User.objects.get(username=username)
    product = Product.objects.get(type=ProductType.MEMBERSHIP, items__channel__ulid=channel_ulid)
    now = datetime.now(timezone.utc)
    content = ProviderSubscriptionData(
        external_id=f"sub_{username}",
        customer_id=f"cus_{username}",
        user_ulid=user.ulid,
        provider=PaymentProvider.STRIPE,
        product_code=product.ulid,
        status=status,
        price=MoneyData(amount=product.prices.get(is_active=True).amount, currency=Currency.JPY),
        started_at=now - timedelta(minutes=1),
        period_ends_at=now + timedelta(days=days),
        canceled_at=now if is_canceled else datetime.min.replace(tzinfo=timezone.utc),
    )
    send_event(event_type, f"evt_{key}_{username}", f"sub_{username}", content)


def join(username: str, channel_ulid: str) -> None:
    set_subscription(username, channel_ulid, "join", WebhookEventType.SUBSCRIPTION_CREATED, SubscriptionStatus.ACTIVE, False, 30)


def schedule_cancel(username: str, channel_ulid: str) -> None:
    set_subscription(username, channel_ulid, "cancel", WebhookEventType.SUBSCRIPTION_UPDATED, SubscriptionStatus.ACTIVE, True, 30)


def end(username: str, channel_ulid: str) -> None:
    set_subscription(username, channel_ulid, "end", WebhookEventType.SUBSCRIPTION_CANCELED, SubscriptionStatus.CANCELED, True, 0)


def limit(kind: str, media_ulid: str) -> None:
    check_database()
    MEDIA_MODELS[kind]._default_manager.filter(ulid=media_ulid).update(is_limited=True)

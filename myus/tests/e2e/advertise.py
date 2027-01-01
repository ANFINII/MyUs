import sys
from datetime import timedelta
from pathlib import Path
from django.conf import settings
from django.core.files import File
from django.utils import timezone
from myus.db.models.advertise import Advertise, AdvertiseShare, AdvertiseShareChannel
from myus.db.models.analytics import Analytics, AnalyticsDaily
from myus.db.models.channel import Channel
from myus.db.models.log import AdvertiseLog
from myus.db.models.media import Video
from myus.db.models.metadata import Category
from myus.db.models.payment import PaymentCustomer, PaymentTransaction
from myus.db.models.user import User, UserPlan
from myus.utils.enum.advertise import AdFormat, AdGender, AdLogSource, AdLogType, AdStatus, AdType
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsObjectType
from myus.utils.enum.i18n import Currency, Region
from myus.utils.enum.media import EncodeStatus, VideoType
from myus.utils.enum.payment import PaymentProvider, PaymentStatus
from myus.utils.enum.user import AgeGroup, PlanName


def check_database() -> None:
    if settings.DATABASES["default"]["NAME"] != "myus_e2e":
        sys.exit("UI テストの DB ではないので止める")


def build_ad(owner: User, title: str, type: AdType, status: AdStatus, format: AdFormat, play_amount: int = 0, is_published: bool = True) -> Advertise:
    is_all = type == AdType.ALL
    return Advertise(
        author=owner, title=title, url="https://example.com", content=title, impression=0, type=type, status=status, format=format,
        gender=AdGender.ALL, weeks=1 if is_all else 0, price=600 if is_all else 0, currency=Currency.JPY, play_amount=play_amount,
        ends_on=None if status == AdStatus.PENDING else timezone.localdate() + timedelta(days=6),
        regions=[r.value for r in Region], ages=[a.value for a in AgeGroup], is_published=is_published,
    )


def create_ad(username: str, title: str, image: str, video: str = "", type: str = "All", status: str = "Active", play_amount: int = 0) -> None:
    check_database()
    ad = build_ad(User.objects.get(username=username), title, AdType(type), AdStatus(status), AdFormat.VIDEO if video else AdFormat.IMAGE, play_amount)
    with Path(image).open("rb") as file:
        ad.image.save("image.jpg", File(file), save=False)
    if video:
        with Path(video).open("rb") as file:
            ad.video.save("video.mp4", File(file), save=False)
    ad.save()
    sys.stdout.write(f"{ad.ulid}\n")


def pay_ad(ulid: str) -> None:
    check_database()
    ad = Advertise.objects.get(ulid=ulid)
    customer, _ = PaymentCustomer.objects.get_or_create(user=ad.author, provider=PaymentProvider.STRIPE, defaults={"external_id": f"cus_{ad.author.username}"})
    ad.transaction = PaymentTransaction.objects.create(payment_customer=customer, external_id=f"pi_{ulid}", status=PaymentStatus.CAPTURED, currency=Currency.JPY, tax_rate=10, paid_at=timezone.now())
    ad.save()


def payment_status(ulid: str) -> None:
    check_database()
    ad = Advertise.objects.get(ulid=ulid)
    if ad.transaction is None:
        sys.exit("決済が無い")

    sys.stdout.write(f"{ad.transaction.status}:{ad.price}\n")


def today() -> None:
    sys.stdout.write(f"{timezone.localdate().isoformat()}\n")


def stop_ads() -> None:
    check_database()
    Advertise.objects.filter(title__startswith="e2e広告", is_published=True).update(is_published=False)


def set_plan(username: str, plan: str) -> None:
    check_database()
    UserPlan.objects.filter(user__username=username).update(plan=PlanName(plan))


def build_work(channel: Channel, title: str) -> Analytics:
    category = Category.objects.order_by("id")[0]
    video = Video.objects.create(channel=channel, category=category, title=title, content=title, type=VideoType.NORMAL, encode_status=EncodeStatus.DONE, is_limited=False, is_published=False, published_at=timezone.now())
    return Analytics.objects.create(owner=channel.owner, channel=channel, object_type=AnalyticsObjectType.VIDEO, object_id=video.id, published_at=timezone.now())


def meet_ad_share_condition(username: str) -> None:
    check_database()
    channel = Channel.objects.get(owner__username=username, is_default=True)
    channel.subscriber_count = 100
    channel.save()
    AnalyticsDaily.objects.create(analytics=build_work(channel, "e2e作品 閲覧"), metric=AnalyticsMetric.VIEW, source="", position=0, count=5000, counted_on=timezone.localdate())


def seed_ad_shares(username: str) -> None:
    check_database()
    channel = Channel.objects.get(owner__username=username, is_default=True)
    now = timezone.now()
    AdvertiseShareChannel.objects.create(channel=channel, started_at=now - timedelta(days=120))
    this_month = timezone.localdate().replace(day=1)
    last_month = (this_month - timedelta(days=1)).replace(day=1)
    month_before = (last_month - timedelta(days=1)).replace(day=1)
    last_month_at = timezone.localtime(now).replace(day=1, hour=12) - timedelta(days=1)
    ad = build_ad(channel.owner, f"e2e広告 分配 {username}", AdType.ALL, AdStatus.ACTIVE, AdFormat.VIDEO, is_published=False)
    ad.save()
    works = [
        ("e2e作品 少ない", [(AdLogType.PLAY, 1000)], now),
        ("e2e作品 多い", [(AdLogType.PLAY, 1000), (AdLogType.PLAY, 1980), (AdLogType.CLICK, 20)], now),
        ("e2e作品 先月", [(AdLogType.PLAY, 2000)], last_month_at),
    ]
    for title, logs, created_at in works:
        analytics = build_work(channel, title)
        for type, amount in logs:
            AdvertiseLog.objects.create(advertise=ad, analytics=analytics, type=type, source=AdLogSource.VIDEO, ip_address="127.0.0.1", amount=amount, created_at=created_at)
    AdvertiseShare.objects.create(user=channel.owner, external_id=f"tr_{username}", month=f"{last_month:%Y-%m}", amount=1400, transfer_amount=1900, transferred_at=now)
    AdvertiseShare.objects.create(user=channel.owner, month=f"{month_before:%Y-%m}", amount=500, transfer_amount=0)

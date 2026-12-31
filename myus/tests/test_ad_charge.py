import pytest
from collections.abc import Callable
from django.utils import timezone
from myus.db.models.advertise import Advertise
from myus.db.models.channel import Channel
from myus.db.models.log import AdvertiseLog
from myus.db.models.media import Video
from myus.db.models.metadata import Category
from myus.db.models.user import User
from myus.usecase.advertise.core import create_advertise_log
from myus.utils.enum.advertise import AdFormat, AdGender, AdLogSource, AdLogType, AdStatus, AdType
from myus.utils.enum.i18n import Currency, Region
from myus.utils.enum.media import EncodeStatus, MediaType, VideoType
from myus.utils.enum.user import AgeGroup


@pytest.mark.django_db
def test_only_logged_in_viewer_is_charged(make_user: Callable[[str], User]) -> None:
    owner = make_user("bob")
    viewer = make_user("alice")
    channel = Channel.objects.create(owner=owner, name="channel", is_default=False)
    category = Category.objects.create(jp_name="その他", en_name="Other")
    video = Video.objects.create(channel=channel, category=category, title="動画", content="動画", type=VideoType.NORMAL, encode_status=EncodeStatus.DONE, is_limited=False, is_published=True, published_at=timezone.now())
    advertise = Advertise.objects.create(
        author=owner, title="広告", url="https://example.com", content="広告", impression=0, type=AdType.ALL, status=AdStatus.ACTIVE, format=AdFormat.VIDEO,
        gender=AdGender.ALL, weeks=2, price=600, currency=Currency.JPY, ends_on=timezone.localdate(),
        regions=[r.value for r in Region], ages=[a.value for a in AgeGroup], is_published=True,
    )

    for type in [AdLogType.PLAY, AdLogType.CLICK]:
        assert create_advertise_log(None, advertise.ulid, MediaType.VIDEO, video.ulid, type, AdLogSource.VIDEO, "203.0.113.5").is_ok

    advertise.refresh_from_db()
    assert (advertise.play_amount, advertise.click_amount) == (0, 0)
    assert list(AdvertiseLog.objects.values_list("amount", flat=True)) == [0, 0]

    for type in [AdLogType.PLAY, AdLogType.CLICK]:
        assert create_advertise_log(viewer.id, advertise.ulid, MediaType.VIDEO, video.ulid, type, AdLogSource.VIDEO, "203.0.113.6").is_ok

    advertise.refresh_from_db()
    assert (advertise.play_amount, advertise.click_amount) == (2, 20)

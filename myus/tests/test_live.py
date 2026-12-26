import pytest
from collections.abc import Callable, Iterator
from datetime import datetime, timedelta
from django.utils import timezone
from typing import Any
from myus.db.models import Category, Channel, Live, VideoLive, LiveUsage, User, UserPlan, Video
from myus.domain.live.provider.data import LiveChannelData, LiveRecordingData, LiveStreamSizeData, LiveStreamData
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.domain.live.validation import LIVE_VIEWER_SECONDS_MAX
from myus.injectors.container import injector
from myus.usecase.live.core import watch_lives
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import LiveStopReason


class FakeLiveProvider(LiveProviderInterface):
    def __init__(self) -> None:
        self.streams: list[LiveStreamData] = []
        self.stopped: list[str] = []
        self.size = LiveStreamSizeData(width=1280, height=720)

    def create_channel(self, name: str) -> Result[LiveChannelData, FatalError]:
        return Result.ok(LiveChannelData(arn="arn", ingest_endpoint="ingest", playback_url="url"))

    def get_channel_name(self, channel_arn: str) -> Result[str, FatalError]:
        return Result.ok("other")

    def delete_channel(self, channel_arn: str) -> Result[None, FatalError]:
        return Result.ok(None)

    def get_stream_key(self, channel_arn: str) -> Result[str, FatalError]:
        return Result.ok("key")

    def create_stream_key(self, channel_arn: str) -> Result[None, FatalError]:
        return Result.ok(None)

    def get_streams(self) -> Result[list[LiveStreamData], FatalError]:
        return Result.ok(self.streams)

    def get_stream_size(self, channel_arn: str) -> Result[LiveStreamSizeData | None, FatalError]:
        return Result.ok(self.size)

    def stop_stream(self, channel_arn: str) -> Result[None, FatalError]:
        self.stopped.append(channel_arn)
        return Result.ok(None)

    def get_recording(self, channel_arn: str) -> Result[LiveRecordingData | None, FatalError]:
        return Result.ok(None)

    def get_recording_file(self, path: str) -> Result[bytes, FatalError]:
        return Result.ok(b"")


@pytest.fixture
def stream(settings: Any) -> Iterator[FakeLiveProvider]:
    settings.LIVE_ENABLED = True
    settings.CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
    settings.IVS_RECORDING_CONFIGURATION_ARN = "recording"
    fake = FakeLiveProvider()
    original = injector.get(LiveProviderInterface)
    injector.binder.bind(LiveProviderInterface, to=fake)
    yield fake
    injector.binder.bind(LiveProviderInterface, to=original)


def set_premium(user: User) -> None:
    UserPlan.objects.filter(user=user).update(plan="Premium")


def make_live(user: User, checked_at: datetime | None = None) -> Live:
    channel = Channel.objects.filter(owner=user).first() or Channel.objects.create(owner=user, name="channel", description="", is_default=True)
    category = Category.objects.create(jp_name="分類", en_name="category")
    video = Video.objects.create(channel=channel, category=category, title="live", content="", type="Live", encode_status="Done", is_limited=False, is_published=True, published_at=timezone.now())
    live = Live.objects.create(channel=channel, channel_arn="arn", ingest_endpoint="ingest", playback_url="url", starts_at=timezone.now(), started_at=checked_at, checked_at=checked_at)
    VideoLive.objects.create(video=video, live=live)
    return live


@pytest.mark.django_db
def test_stop_at_viewer_limit(make_user: Callable[[str], User], stream: FakeLiveProvider) -> None:
    user = make_user("broadcaster")
    set_premium(user)
    live = make_live(user, timezone.now() - timedelta(seconds=30))
    LiveUsage.objects.create(user=user, month_on=timezone.localdate().replace(day=1), viewer_seconds=LIVE_VIEWER_SECONDS_MAX - 10)
    stream.streams = [LiveStreamData(channel_arn="arn", stream_id="st", viewer_count=2)]

    assert watch_lives().is_ok

    live.refresh_from_db()
    assert live.stop_reason == LiveStopReason.LIMIT
    assert live.ended_at is not None
    assert stream.stopped == ["arn"]


@pytest.mark.django_db
def test_stop_without_plan(make_user: Callable[[str], User], stream: FakeLiveProvider) -> None:
    live = make_live(make_user("broadcaster"))
    stream.streams = [LiveStreamData(channel_arn="arn", stream_id="st", viewer_count=0)]

    assert watch_lives().is_ok

    live.refresh_from_db()
    assert live.stop_reason == LiveStopReason.PLAN
    assert stream.stopped == ["arn"]


@pytest.mark.django_db
def test_stop_over_720p(make_user: Callable[[str], User], stream: FakeLiveProvider) -> None:
    user = make_user("broadcaster")
    set_premium(user)
    live = make_live(user)
    stream.size = LiveStreamSizeData(width=1920, height=1080)
    stream.streams = [LiveStreamData(channel_arn="arn", stream_id="st", viewer_count=0)]

    assert watch_lives().is_ok

    live.refresh_from_db()
    assert live.stop_reason == LiveStopReason.RESOLUTION

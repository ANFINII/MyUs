from datetime import datetime, timedelta, timezone
import jwt
from django.conf import settings
from myus.utils.enum.media import LiveStatus


LIVE_TOKEN_SECONDS = 60 * 60


def is_live_enabled() -> bool:
    return bool(settings.LIVE_ENABLED)


def is_live_configured() -> bool:
    return settings.IVS_RECORDING_CONFIGURATION_ARN != ""


def live_status(started_at: datetime | None, ended_at: datetime | None) -> LiveStatus:
    if ended_at is not None:
        return LiveStatus.ENDED
    if started_at is not None:
        return LiveStatus.LIVE
    return LiveStatus.SCHEDULED


def create_live_playback_url(playback_url: str, channel_arn: str) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=LIVE_TOKEN_SECONDS)
    payload = {"aws:channel-arn": channel_arn, "exp": int(expires_at.timestamp())}
    token = jwt.encode(payload, settings.IVS_PLAYBACK_PRIVATE_KEY, algorithm="ES384")
    return f"{playback_url}?token={token}"

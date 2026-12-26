from datetime import datetime
from ninja import UploadedFile
from django.conf import settings
from django.utils import timezone
from myus.domain.live.data import LiveData
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.domain.live.validation import LIVE_BROADCAST_SECONDS_MAX, LIVE_VIEWER_SECONDS_MAX, validate_starts_at, validate_usage
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.media.validation import validate_published_at
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, WriteError
from myus.utils.enum.media import EncodeStatus, LiveStatus, LiveStopReason, VideoType
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.file import delete_thumbnails, public_storage
from myus.utils.functions.live import create_live_playback_url, is_live_configured, is_live_enabled, live_status
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_video_live_data, delete_live_channel_data, get_live_data, get_live_usage_data
from .dto import LiveCreateDTO, LiveOwnerDTO, LivePlaybackDTO
from ..channel.core import get_channel_data
from ..media.dto import MediaCreateDTO
from ..media.metadata.category.convert import get_category_data
from ..payment.membership.convert import check_limited_data, check_member_data
from ..payment.subscription.convert import get_plan_data


@Result.shield_exception()
def create_live(user_id: int, input: LiveCreateDTO, thumbnail: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    if not is_live_enabled() or not is_live_configured():
        log.warning("live disabled", user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    plan_ret = get_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    if plan is None or not plan.is_live:
        return Result.err(ForbiddenError("error.livePlanRequired"))

    usage_ret = get_live_usage_data(user_id)
    if usage_ret.is_err:
        return Result.err(usage_ret.err_value)

    usage = usage_ret.ok_value
    limit_ret = validate_usage(usage)
    if limit_ret.is_err:
        return Result.err(limit_ret.err_value)

    now = timezone.localtime()
    published_at_ret = validate_published_at(input.published_at, now)
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    starts_at_ret = validate_starts_at(input.starts_at, now)
    if starts_at_ret.is_err:
        return Result.err(starts_at_ret.err_value)

    upload_ret = validate_uploads([(thumbnail, ImageUpload.VIDEO)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    if input.is_limited:
        limited_ret = check_limited_data(user_id, channel)
        if limited_ret.is_err:
            return Result.err(limited_ret.err_value)

    category_ret = get_category_data(input.category_ulid)
    if category_ret.is_err:
        return Result.err(category_ret.err_value)

    category = category_ret.ok_value
    provider = injector.get(LiveProviderInterface)
    channel_data_ret = provider.create_channel(f"{settings.LIVE_CHANNEL_PREFIX}-{channel.ulid}")
    if channel_data_ret.is_err:
        return Result.err(channel_data_ret.err_value)

    live_channel = channel_data_ret.ok_value
    video = VideoData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        type=VideoType.LIVE,
        thumbnail=save_upload(thumbnail, ImageUpload.VIDEO, channel.ulid),
        video="",
        convert="",
        encode_status=EncodeStatus.DONE,
        view_count=0,
        like_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category,
        hashtags=[],
        live=None,
    )
    live = LiveData(
        id=0,
        channel_id=channel.id,
        channel_ulid=channel.ulid,
        owner_id=user_id,
        is_owner_banned=False,
        channel_arn=live_channel.arn,
        ingest_endpoint=live_channel.ingest_endpoint,
        playback_url=live_channel.playback_url,
        stream_id="",
        viewer_count=0,
        stop_reason=LiveStopReason.NONE,
        starts_at=input.starts_at,
        stopped_at=None,
        started_at=None,
        ended_at=None,
        checked_at=None,
        archived_at=None,
    )

    save_ret = atomic_result(lambda: create_video_live_data(video, live))
    if save_ret.is_err:
        delete_live_channel_data(live_channel.arn)
        delete_thumbnails([video.thumbnail], public_storage())
        return Result.err(save_ret.err_value)

    video_id = save_ret.ok_value
    repo = injector.get(VideoInterface)
    videos_ret = repo.bulk_get([video_id])
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    videos = videos_ret.ok_value
    return Result.ok(MediaCreateDTO(ulid=videos[0].ulid))


@Result.shield_exception()
def get_video_data(ulid: str, owner_id: int = 0, is_published: bool | None = None) -> Result[VideoData, FindError]:
    repo = injector.get(VideoInterface)
    ids_ret = repo.get_ids(MediaFilterOption(ulid=ulid, owner_id=owner_id, is_published=is_published), MediaSortOption(), MediaPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_live_me(user_id: int, ulid: str) -> Result[LiveOwnerDTO, FindError]:
    if not is_live_enabled():
        return Result.err(NotFoundError("error.mediaNotFound"))

    video_ret = get_video_data(ulid, owner_id=user_id)
    if video_ret.is_err:
        return Result.err(video_ret.err_value)

    video = video_ret.ok_value
    live_ret = get_live_data(video.id)
    if live_ret.is_err:
        return Result.err(live_ret.err_value)

    live = live_ret.ok_value
    usage_ret = get_live_usage_data(user_id)
    if usage_ret.is_err:
        return Result.err(usage_ret.err_value)

    usage = usage_ret.ok_value
    status = live_status(live.started_at, live.ended_at)
    stream_key = ""
    if status != LiveStatus.ENDED:
        key_ret = injector.get(LiveProviderInterface).get_stream_key(live.channel_arn)
        if key_ret.is_err:
            return Result.err(key_ret.err_value)

        stream_key = key_ret.ok_value

    return Result.ok(LiveOwnerDTO(
        status=status,
        stop_reason=live.stop_reason,
        starts_at=live.starts_at,
        ingest_url="" if status == LiveStatus.ENDED else f"rtmps://{live.ingest_endpoint}:443/app/",
        stream_key=stream_key,
        broadcast_seconds=usage.broadcast_seconds,
        broadcast_seconds_max=LIVE_BROADCAST_SECONDS_MAX,
        viewer_seconds=usage.viewer_seconds,
        viewer_seconds_max=LIVE_VIEWER_SECONDS_MAX,
    ))


@Result.shield_exception()
def create_live_key(user_id: int, ulid: str) -> Result[None, AccessError]:
    if not is_live_enabled():
        return Result.err(NotFoundError("error.mediaNotFound"))

    video_ret = get_video_data(ulid, owner_id=user_id)
    if video_ret.is_err:
        return Result.err(video_ret.err_value)

    video = video_ret.ok_value
    live_ret = get_live_data(video.id)
    if live_ret.is_err:
        return Result.err(live_ret.err_value)

    live = live_ret.ok_value
    if live.ended_at is not None:
        return Result.err(ForbiddenError("error.saveFailed"))

    provider = injector.get(LiveProviderInterface)
    reset_ret = provider.create_stream_key(live.channel_arn)
    if reset_ret.is_err:
        return Result.err(reset_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_live_playback(user_id: int | None, ulid: str) -> Result[LivePlaybackDTO, FindError]:
    if not is_live_enabled():
        return Result.err(NotFoundError("error.mediaNotFound"))

    video_ret = get_video_data(ulid, is_published=True)
    if video_ret.is_err:
        return Result.err(video_ret.err_value)

    video = video_ret.ok_value
    live_ret = get_live_data(video.id)
    if live_ret.is_err:
        return Result.err(live_ret.err_value)

    live = live_ret.ok_value
    status = live_status(live.started_at, live.ended_at)
    member_ret = check_member_data(video.is_limited, video.channel, user_id)
    if member_ret.is_err and isinstance(member_ret.err_value, FatalError):
        return Result.err(member_ret.err_value)

    url = ""
    if status == LiveStatus.LIVE and member_ret.is_ok:
        url = create_live_playback_url(live.playback_url, live.channel_arn)

    return Result.ok(LivePlaybackDTO(status=status, starts_at=live.starts_at, viewer_count=live.viewer_count, url=url))

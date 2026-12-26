from dataclasses import replace
from datetime import datetime
from django.core.files.base import ContentFile
from django.utils import timezone
from myus.domain.live.data import LiveData
from myus.domain.live.interface import LiveInterface
from myus.domain.live.provider.data import LiveRecordingData, LiveStreamData
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.domain.live.usage.data import LiveUsageData
from myus.domain.live.usage.interface import FilterOption as UsageFilterOption, LiveUsageInterface, PageOption as UsagePageOption, SortOption as UsageSortOption
from myus.domain.live.validation import LIVE_ARCHIVE_WAIT_SECONDS, LIVE_RECONNECT_SECONDS, LIVE_SHORT_SIDE_MAX, validate_usage
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.media.video.live.data import VideoLiveData
from myus.domain.media.video.live.interface import FilterOption as VideoLiveFilterOption, PageOption as VideoLivePageOption, SortOption as VideoLiveSortOption, VideoLiveInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.enum.media import LiveStopReason
from myus.utils.enum.upload import MediaUpload
from myus.utils.functions.common import new_ulid
from myus.utils.functions.file import public_storage, video_path
from myus.utils.functions.live import is_live_enabled
from ..media.main.video.convert import create_video_data, save_video_data
from ..payment.subscription.convert import get_plan_data


@Result.shield_exception()
def create_video_live_data(video: VideoData, live: LiveData) -> Result[int, FatalError]:
    video_ret = create_video_data(video)
    if video_ret.is_err:
        return Result.err(video_ret.err_value)

    video_id = video_ret.ok_value
    live_repo = injector.get(LiveInterface)
    live_ids_ret = live_repo.bulk_save([live])
    if live_ids_ret.is_err:
        return Result.err(live_ids_ret.err_value)

    live_ids = live_ids_ret.ok_value
    repo = injector.get(VideoLiveInterface)
    save_ret = repo.bulk_save([VideoLiveData(id=0, video_id=video_id, live_id=live_ids[0])])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(video_id)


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
def get_video_live_data(filter: VideoLiveFilterOption) -> Result[list[VideoLiveData], FatalError]:
    repo = injector.get(VideoLiveInterface)
    ids_ret = repo.get_ids(filter, VideoLiveSortOption(), VideoLivePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return repo.bulk_get(ids)


@Result.shield_exception()
def get_live_data(video_id: int) -> Result[LiveData, FindError]:
    links_ret = get_video_live_data(VideoLiveFilterOption(video_ids=[video_id]))
    if links_ret.is_err:
        return Result.err(links_ret.err_value)

    links = links_ret.ok_value
    if len(links) == 0:
        log.info("not found", video_id=video_id)
        return Result.err(NotFoundError("error.mediaNotFound"))

    repo = injector.get(LiveInterface)
    objs_ret = repo.bulk_get([links[0].live_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_live_usage_data(user_id: int) -> Result[LiveUsageData, FatalError]:
    month_on = timezone.localdate().replace(day=1)
    repo = injector.get(LiveUsageInterface)
    ids_ret = repo.get_ids(UsageFilterOption(user_id=user_id, month_on=month_on), UsageSortOption(), UsagePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(LiveUsageData(id=0, user_id=user_id, month_on=month_on, broadcast_seconds=0, viewer_seconds=0))

    return Result.ok(objs[0])


@Result.shield_exception()
def save_live_data(data: LiveData) -> Result[None, FatalError]:
    repo = injector.get(LiveInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_stopped_live_data(data: LiveData, reason: LiveStopReason, now: datetime) -> Result[None, FatalError]:
    provider = injector.get(LiveProviderInterface)
    stop_ret = provider.stop_stream(data.channel_arn)
    if stop_ret.is_err:
        return Result.err(stop_ret.err_value)

    log.info("stopped", live_id=data.id, reason=reason.value)
    return save_live_data(replace(data, stop_reason=reason, viewer_count=0, ended_at=now))


@Result.shield_exception()
def check_live_data(data: LiveData, stream: LiveStreamData | None, now: datetime) -> Result[None, FatalError]:
    if data.stopped_at is not None:
        return save_stopped_live_data(data, LiveStopReason.ADMIN, now)

    if stream is None:
        if data.checked_at is None or (now - data.checked_at).total_seconds() < LIVE_RECONNECT_SECONDS:
            return Result.ok(None)
        return save_stopped_live_data(data, LiveStopReason.NONE, now)

    if not is_live_enabled():
        return save_stopped_live_data(data, LiveStopReason.ADMIN, now)

    repo = injector.get(LiveInterface)
    claim_ret = repo.save_checked_at(data.id, data.checked_at, now)
    if claim_ret.is_err:
        return Result.err(claim_ret.err_value)

    if not claim_ret.ok_value:
        return Result.ok(None)

    seconds = 0 if data.checked_at is None else int((now - data.checked_at).total_seconds())
    usage_repo = injector.get(LiveUsageInterface)
    month_on = timezone.localtime(now).date().replace(day=1)
    amount_ret = usage_repo.save_amount(data.owner_id, month_on, seconds, seconds * stream.viewer_count)
    if amount_ret.is_err:
        return Result.err(amount_ret.err_value)

    checked = replace(data, started_at=data.started_at or now, checked_at=now, viewer_count=stream.viewer_count)
    plan_ret = get_plan_data(data.owner_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    if data.is_owner_banned or plan is None or not plan.is_live:
        return save_stopped_live_data(checked, LiveStopReason.PLAN, now)

    usage_ret = get_live_usage_data(data.owner_id)
    if usage_ret.is_err:
        return Result.err(usage_ret.err_value)

    usage = usage_ret.ok_value
    if validate_usage(usage).is_err:
        return save_stopped_live_data(checked, LiveStopReason.LIMIT, now)

    if stream.stream_id != data.stream_id:
        provider = injector.get(LiveProviderInterface)
        size_ret = provider.get_stream_size(data.channel_arn)
        if size_ret.is_err:
            return Result.err(size_ret.err_value)

        size = size_ret.ok_value
        if size is not None:
            if min(size.width, size.height) > LIVE_SHORT_SIDE_MAX:
                return save_stopped_live_data(checked, LiveStopReason.RESOLUTION, now)
            checked = replace(checked, stream_id=stream.stream_id)

    return save_live_data(checked)


@Result.shield_exception()
def save_recording_data(channel_ulid: str, recording: LiveRecordingData) -> Result[str, FatalError]:
    provider = injector.get(LiveProviderInterface)
    storage = public_storage()
    stem = new_ulid()
    directory = video_path(MediaUpload.VIDEO, channel_ulid, ".m3u8").rsplit("/", 1)[0]

    playlist_ret = provider.get_recording_file(f"{recording.directory}/{recording.playlist}")
    if playlist_ret.is_err:
        return Result.err(playlist_ret.err_value)

    lines = playlist_ret.ok_value.decode().splitlines()
    names = dict.fromkeys(line for line in lines if line != "" and not line.startswith("#"))
    for name in names:
        file_ret = provider.get_recording_file(f"{recording.directory}/{name}")
        if file_ret.is_err:
            return Result.err(file_ret.err_value)

        storage.save(f"{directory}/{stem}_{name}", ContentFile(file_ret.ok_value))

    body = [f"{stem}_{line}" if line in names else line for line in lines]
    if "#EXT-X-ENDLIST" not in body:
        body.append("#EXT-X-ENDLIST")
    path = storage.save(f"{directory}/{stem}.m3u8", ContentFile(("\n".join(body) + "\n").encode()))
    return Result.ok(path)


@Result.shield_exception()
def save_archive_data(data: LiveData, now: datetime) -> Result[None, FatalError]:
    provider = injector.get(LiveProviderInterface)
    if data.started_at is not None:
        recording_ret = provider.get_recording(data.channel_arn)
        if recording_ret.is_err:
            return Result.err(recording_ret.err_value)

        recording = recording_ret.ok_value
        is_waiting = data.ended_at is not None and (now - data.ended_at).total_seconds() < LIVE_ARCHIVE_WAIT_SECONDS
        if recording is None and is_waiting:
            return Result.ok(None)

        links_ret = get_video_live_data(VideoLiveFilterOption(live_ids=[data.id]))
        if links_ret.is_err:
            return Result.err(links_ret.err_value)

        links = links_ret.ok_value
        if recording is None:
            log.error("recording not found", live_id=data.id)
        elif len(links) > 0:
            path_ret = save_recording_data(data.channel_ulid, recording)
            if path_ret.is_err:
                return Result.err(path_ret.err_value)

            path = path_ret.ok_value
            video_repo = injector.get(VideoInterface)
            videos_ret = video_repo.bulk_get([links[0].video_id])
            if videos_ret.is_err:
                return Result.err(videos_ret.err_value)

            videos = videos_ret.ok_value
            video_ret = save_video_data(replace(videos[0], video=path, convert=path))
            if video_ret.is_err:
                return Result.err(video_ret.err_value)

    delete_ret = provider.delete_channel(data.channel_arn)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return save_live_data(replace(data, archived_at=now))


@Result.shield_exception()
def delete_live_channel_data(channel_arn: str) -> Result[None, FatalError]:
    provider = injector.get(LiveProviderInterface)
    stop_ret = provider.stop_stream(channel_arn)
    if stop_ret.is_err:
        return Result.err(stop_ret.err_value)

    return provider.delete_channel(channel_arn)

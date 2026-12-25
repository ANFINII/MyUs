from typing import assert_never
from ninja import UploadedFile
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.media.video.validation import validate_short
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidateError, ValidationError
from myus.utils.enum.analytics import AnalyticsObjectType
from myus.utils.enum.media import CommentTypeNo, MediaType, VideoType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.file import complete_multipart_upload, delete_stored_file, read_upload_token, stored_file_size
from myus.utils.functions.media import is_stored_media, probe_stored_video, save_short_thumbnail, save_upload
from ...collection.series.convert import delete_series_media_data
from ...interaction.comment.convert import delete_comments_data
from ...metadata.relation.convert import delete_media_relation_data
from ....analytics.convert import delete_analytics_data, save_analytics_data
from ....notification.convert import delete_notification_data
from ....payment.subscription.convert import get_plan_data


@Result.shield_exception()
def create_video_data(data: VideoData) -> Result[int, FatalError]:
    repo = injector.get(VideoInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    return Result.ok(new_ids[0])


@Result.shield_exception()
def save_video_data(data: VideoData) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    analytics_ret = save_analytics_data(AnalyticsObjectType.VIDEO, data.id, data.category.id, data.published_at)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)


    return Result.ok(None)


@Result.shield_exception()
def delete_video_data(ids: list[int]) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    analytics_ret = delete_analytics_data(AnalyticsObjectType.VIDEO, ids)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.VIDEO, ids)
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    comment_ret = delete_comments_data(CommentTypeNo.VIDEO, ids)
    if comment_ret.is_err:
        return Result.err(comment_ret.err_value)

    series_ret = delete_series_media_data(MediaType.VIDEO, ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    relation_ret = delete_media_relation_data(MediaType.VIDEO, ids)
    if relation_ret.is_err:
        return Result.err(relation_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_uploaded_video_data(token: str, user_id: int, type: VideoType) -> Result[str, ValidateError]:
    data = read_upload_token(token)
    if data is None or data.user_id != user_id:
        log.warning("invalid token", user_id=user_id)
        return Result.err(ValidationError("error.uploadFailed"))

    plan_ret = get_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    max_size = plan.max_video_size if plan is not None else 0
    complete_multipart_upload(data.path, data.upload_id)
    if stored_file_size(data.path) > max_size:
        log.warning("too large", path=data.path, max_size=max_size)
        delete_stored_file(data.path)
        return Result.err(ValidationError("error.fileTooLarge"))

    if not is_stored_media(data.path, MediaUpload.VIDEO):
        log.warning("unsupported format", path=data.path)
        delete_stored_file(data.path)
        return Result.err(ValidationError("error.fileTypeInvalid"))

    if type == VideoType.SHORT:
        probe = probe_stored_video(data.path)
        short_ret = validate_short(probe) if probe is not None else Result.err(ValidationError("error.fileTypeInvalid"))
        if short_ret.is_err:
            log.warning("invalid short", path=data.path, probe=probe)
            delete_stored_file(data.path)
            return Result.err(short_ret.err_value)

    return Result.ok(data.path)


def save_video_thumbnail(file: UploadedFile, channel_ulid: str, type: VideoType) -> str:
    match type:
        case VideoType.NORMAL | VideoType.LIVE:
            return save_upload(file, ImageUpload.VIDEO, channel_ulid)
        case VideoType.SHORT:
            return save_short_thumbnail(file, channel_ulid)
        case _:
            assert_never(type)

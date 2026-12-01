from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import CommentTypeNo, MediaType
from myus.utils.enum.notification import NotificationObjectType
from ...media.collection.series.convert import delete_series_media_data
from ...media.interaction.comment.convert import delete_comments_data
from ...media.metadata.relation.convert import delete_media_relation_data
from ...notification.convert import delete_notification_data


@Result.shield_exception()
def save_video_data(data: VideoData) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)


    return Result.ok(None)


@Result.shield_exception()
def delete_video_data(ids: list[int]) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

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

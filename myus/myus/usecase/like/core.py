from myus.domain.comment.interface import CommentInterface, FilterOption as CommentFilterOption, PageOption as CommentPageOption, SortOption as CommentSortOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.injectors.container import injector
from myus.utils.common.result import AccessError, NotFoundError, Result
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from .convert import save_like_data
from ..analytics.convert import media_analytics_data, save_analytics_daily_data
from ..media.common import get_media_repository
from ..notification.convert import create_notification_data, delete_notification_data
from ..payment.membership.convert import check_member_data
from ..user.dto import LikeDTO


@Result.shield_exception()
def like_media(user_id: int, media_type: MediaType, ulid: str) -> Result[LikeDTO, AccessError]:
    media_repo = get_media_repository(media_type)
    ids_ret = media_repo.get_ids(MediaFilterOption(ulid=ulid, is_published=True), MediaSortOption(), MediaPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.err(NotFoundError("error.mediaNotFound"))

    medias_ret = media_repo.bulk_get(ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    member_ret = check_member_data(medias[0].is_limited, medias[0].channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    like_ret = save_like_data(LikeObjectType(media_type.value), ids[0], user_id)
    if like_ret.is_err:
        return Result.err(like_ret.err_value)

    is_like, like_count = like_ret.ok_value
    metric = AnalyticsMetric.LIKE if is_like else AnalyticsMetric.UNLIKE
    count_ret = save_analytics_daily_data(media_analytics_data(media_type, medias[0]), metric)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    return Result.ok(LikeDTO(like_count=like_count, is_like=is_like))


@Result.shield_exception()
def like_comment(user_id: int, ulid: str) -> Result[LikeDTO, AccessError]:
    if len(ulid) == 0:
        return Result.err(NotFoundError("error.commentNotFound"))

    comment_repo = injector.get(CommentInterface)
    ids_ret = comment_repo.get_ids(CommentFilterOption(ulid=ulid), CommentSortOption(), CommentPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.err(NotFoundError("error.commentNotFound"))

    comments_ret = comment_repo.bulk_get(ids)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comment = comments_ret.ok_value[0]
    media_repo = get_media_repository(MediaType(comment.type_name))
    medias_ret = media_repo.bulk_get([comment.object_id])
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if len(medias) == 0:
        return Result.err(NotFoundError("error.mediaNotFound"))

    member_ret = check_member_data(medias[0].is_limited, medias[0].channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    like_ret = save_like_data(LikeObjectType.COMMENT, ids[0], user_id)
    if like_ret.is_err:
        return Result.err(like_ret.err_value)

    is_like, like_count = like_ret.ok_value
    if is_like:
        create_ret = create_notification_data(user_id, comment.author_id, NotificationTypeNo.LIKE, comment.id, NotificationObjectType.COMMENT)
        if create_ret.is_err:
            return Result.err(create_ret.err_value)
    else:
        delete_ret = delete_notification_data(NotificationObjectType.COMMENT, [ids[0]], NotificationTypeNo.LIKE, user_id)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    return Result.ok(LikeDTO(like_count=like_count, is_like=is_like))

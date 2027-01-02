from dataclasses import replace
from datetime import datetime
from django.utils import timezone
from myus.domain.comment.data import CommentData
from myus.domain.comment.interface import CommentInterface, FilterOption, PageOption, SortOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.media.video.data import VideoData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, ForbiddenError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.media import CommentTypeNo, LiveStatus, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.map import comment_type_no_map
from myus.utils.functions.transaction import atomic_result
from .convert import get_comment_data, save_comment_data, delete_comment_data
from .dto import CommentCreateDTO, CommentDTO, CommentPinDTO
from ...common import get_media_repository
from ....analytics.convert import media_analytics_data, save_analytics_daily_data
from ....broadcast.convert import broadcast_create_comment
from ....notification.convert import create_notification_data
from ....payment.membership.convert import check_member_data
from ....user.convert import get_author_data


@Result.shield_exception()
def create_comment(user_id: int, input: CommentCreateDTO) -> Result[CommentDTO, AccessError]:
    repo = injector.get(CommentInterface)
    media_repo = get_media_repository(MediaType(input.type_name.value))
    media_ids_ret = media_repo.get_ids(MediaFilterOption(ulid=input.object_ulid, is_published=True), MediaSortOption(), MediaPageOption())
    if media_ids_ret.is_err:
        return Result.err(media_ids_ret.err_value)

    media_ids = media_ids_ret.ok_value
    if len(media_ids) == 0:
        log.warning("not found", media_type=input.type_name.value, media_ulid=input.object_ulid)
        return Result.err(NotFoundError("error.commentCreateFailed"))

    medias_ret = media_repo.bulk_get(media_ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    member_ret = check_member_data(medias[0].is_limited, medias[0].channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    type_no = comment_type_no_map(input.type_name)
    parent: CommentData | None = None
    parent_ulid = input.parent_ulid
    if parent_ulid:
        parent_ids_ret = repo.get_ids(FilterOption(ulid=parent_ulid, type_no=type_no, object_id=media_ids[0], is_parent=True), SortOption(), PageOption())
        if parent_ids_ret.is_err:
            return Result.err(parent_ids_ret.err_value)

        parent_ids = parent_ids_ret.ok_value
        if len(parent_ids) == 0:
            return Result.err(NotFoundError("error.commentCreateFailed"))

        parents_ret = repo.bulk_get(parent_ids)
        if parents_ret.is_err:
            return Result.err(parents_ret.err_value)

        parents = parents_ret.ok_value
        parent = parents[0]

    author_ret = get_author_data(user_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    new_comment = CommentData(
        id=0,
        ulid="",
        author_id=user_id,
        parent_id=parent.id if parent is not None else None,
        type_no=type_no,
        type_name=input.type_name,
        object_id=media_ids[0],
        text=input.text,
        like_count=0,
        pinned_at=None,
        deleted_at=None,
        created_at=datetime.min,
        updated_at=datetime.min,
    )

    new_ids_ret = repo.bulk_save([new_comment])
    if new_ids_ret.is_err:
        return Result.err(new_ids_ret.err_value)

    new_ids = new_ids_ret.ok_value
    objs_ret = repo.bulk_get(new_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    assert len(objs) > 0, "error.commentCreateFailed"
    obj = objs[0]

    count_ret = save_analytics_daily_data(media_analytics_data(MediaType(input.type_name.value), medias[0]), AnalyticsMetric.COMMENT)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    if parent is not None:
        notification_ret = create_notification_data(user_id, parent.author_id, NotificationTypeNo.REPLY, obj.id, NotificationObjectType.COMMENT)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.COMMENT.value, object_id=obj.id)

    data = CommentDTO(
        ulid=obj.ulid,
        text=obj.text,
        like_count=obj.like_count,
        is_comment_like=False,
        pinned_at=obj.pinned_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        author=author,
        replys=[],
    )

    media = medias[0]
    if parent is None and isinstance(media, VideoData) and media.live is not None and media.live.status != LiveStatus.ENDED:
        broadcast_create_comment(media.ulid, data)

    return Result.ok(data)


@Result.shield_exception()
def update_comment(user_id: int, comment_ulid: str, text: str) -> Result[None, AccessError]:
    obj_ret = get_comment_data(comment_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.commentNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", comment_ulid=comment_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.commentUpdateFailed"))

    save_ret = save_comment_data(replace(obj, text=text))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_comment(user_id: int, comment_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_comment_data(comment_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.commentNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", comment_ulid=comment_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.commentDeleteFailed"))

    delete_ret = atomic_result(lambda: delete_comment_data(obj))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def pin_comment(user_id: int, comment_ulid: str) -> Result[CommentPinDTO, WriteError]:
    repo = injector.get(CommentInterface)
    obj_ret = get_comment_data(comment_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.commentNotFound"))

    media_repo = get_media_repository(MediaType(obj.type_name))
    medias_ret = media_repo.bulk_get([obj.object_id])
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if len(medias) == 0:
        log.warning("not found", media_type=obj.type_name, media_id=obj.object_id)
        return Result.err(NotFoundError("error.mediaNotFound"))

    if medias[0].channel.owner.id != user_id:
        log.warning("owner mismatch", comment_ulid=comment_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.pinFailed"))

    if obj.parent_id is not None:
        return Result.err(ValidationError("error.pinReply"))

    ids_ret = repo.get_ids(FilterOption(type_no=CommentTypeNo(obj.type_no), object_id=obj.object_id, is_pinned=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    pinned_ret = repo.bulk_get(ids)
    if pinned_ret.is_err:
        return Result.err(pinned_ret.err_value)

    pinned = pinned_ret.ok_value
    is_pinned = obj.pinned_at is None
    unpinned = [replace(o, pinned_at=None) for o in pinned if o.id != obj.id]
    target = replace(obj, pinned_at=timezone.now() if is_pinned else None)
    save_ret = repo.bulk_save([*unpinned, target])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(CommentPinDTO(is_pinned=is_pinned))

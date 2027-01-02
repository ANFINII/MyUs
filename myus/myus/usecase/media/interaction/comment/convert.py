from dataclasses import replace
from django.utils import timezone
from myus.domain.comment.data import CommentData
from myus.domain.comment.interface import CommentInterface, FilterOption, PageOption, SortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import CommentTypeNo
from myus.utils.enum.notification import NotificationObjectType
from .dto import CommentDTO, ReplyDTO
from ....like.convert import get_liked_ids_data
from ....notification.convert import delete_notification_data
from ....user.convert import get_author_map_data


@Result.shield_exception()
def get_comment_data(comment_ulid: str) -> Result[CommentData | None, FatalError]:
    if len(comment_ulid) == 0:
        return Result.ok(None)

    repo = injector.get(CommentInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=comment_ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", comment_ulid=comment_ulid)
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def save_comment_data(data: CommentData) -> Result[None, FatalError]:
    repo = injector.get(CommentInterface)
    ret = repo.bulk_save([data])
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_comment_data(data: CommentData) -> Result[None, FatalError]:
    repo = injector.get(CommentInterface)
    save_ret = repo.bulk_save([replace(data, deleted_at=timezone.now())])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    reply_ids: list[int] = []
    if data.parent_id is None:
        ids_ret = repo.get_ids(FilterOption(type_no=CommentTypeNo(data.type_no), object_id=data.object_id, is_parent=False), SortOption(), PageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        replies_ret = repo.bulk_get(ids)
        if replies_ret.is_err:
            return Result.err(replies_ret.err_value)

        replies = replies_ret.ok_value
        reply_ids = [r.id for r in replies if r.parent_id == data.id]

    notification_ret = delete_notification_data(NotificationObjectType.COMMENT, [data.id, *reply_ids])
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_comments_data(type_no: CommentTypeNo, object_ids: list[int]) -> Result[None, FatalError]:
    repo = injector.get(CommentInterface)
    ids_ret = repo.get_ids(FilterOption(type_no=type_no, object_ids=object_ids), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    save_ret = repo.bulk_save([replace(c, deleted_at=timezone.now()) for c in objs])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.COMMENT, ids)
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_comments_data(type_no: CommentTypeNo, object_id: int, user_id: int | None) -> Result[list[CommentDTO], FatalError]:
    repo = injector.get(CommentInterface)
    ids_ret = repo.get_ids(FilterOption(type_no=type_no, object_id=object_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    all_comments_ret = repo.bulk_get(ids)
    if all_comments_ret.is_err:
        return Result.err(all_comments_ret.err_value)

    all_comments = all_comments_ret.ok_value
    objs = [c for c in all_comments if c.parent_id is None]
    replies = [c for c in all_comments if c.parent_id is not None]
    author_ids = list({c.author_id for c in objs} | {r.author_id for r in replies})
    author_map_ret = get_author_map_data(author_ids)
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value

    reply_map: dict[int, list[CommentData]] = {}
    for r in replies:
        if r.parent_id is not None:
            reply_map.setdefault(r.parent_id, []).append(r)

    liked_ids: set[int] = set()
    if user_id is not None:
        liked_ids_ret = get_liked_ids_data(LikeObjectType.COMMENT, ids, user_id)
        if liked_ids_ret.is_err:
            return Result.err(liked_ids_ret.err_value)

        liked_comment_ids = liked_ids_ret.ok_value
        liked_ids = set(liked_comment_ids)

    data = [
        CommentDTO(
            ulid=c.ulid,
            text=c.text,
            like_count=c.like_count,
            is_comment_like=c.id in liked_ids,
            pinned_at=c.pinned_at,
            created_at=c.created_at,
            updated_at=c.updated_at,
            author=author_map[c.author_id],
            replys=[
                ReplyDTO(
                    ulid=r.ulid,
                    text=r.text,
                    like_count=r.like_count,
                    is_comment_like=r.id in liked_ids,
                    created_at=r.created_at,
                    updated_at=r.updated_at,
                    author=author_map[r.author_id],
                )
                for r in reply_map.get(c.id, [])
            ],
        ) for c in objs
    ]
    return Result.ok(data)

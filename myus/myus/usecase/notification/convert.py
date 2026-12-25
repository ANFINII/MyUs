from functools import partial
from myus.domain.follow.interface import FilterOption as FollowFilterOption, FollowInterface, PageOption as FollowPageOption, SortOption as FollowSortOption
from myus.domain.notification.data import NotificationData
from myus.domain.notification.interface import FilterOption, NotificationInterface, PageOption, SortOption
from myus.domain.user.data import UserNotificationData
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.notification import NotificationObjectType, NotificationType, NotificationTypeNo
from myus.utils.functions.common import create_url
from myus.utils.functions.transaction import after_commit
from .dto import NotificationUserDTO
from ..broadcast.convert import broadcast_create_notification


NOTIFICATION_LIMIT = 50
CHAT_EXPIRE_NOTICE_DAYS = 3


@Result.shield_exception()
def get_notification_data(receiver_id: int, enabled_types: tuple[NotificationTypeNo, ...]) -> Result[list[NotificationData], FatalError]:
    repo = injector.get(NotificationInterface)
    ids_ret = repo.get_ids(FilterOption(receiver_id=receiver_id, enabled_types=enabled_types, exclude_user_id=receiver_id), SortOption(), PageOption(limit=NOTIFICATION_LIMIT))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok([])

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def get_notification_user_map_data(user_ids: list[int]) -> Result[dict[int, NotificationUserDTO], FatalError]:
    if len(user_ids) == 0:
        return Result.ok({})

    repo = injector.get(UserInterface)
    ret = repo.bulk_get(user_ids)
    if ret.is_err:
        return Result.err(ret.err_value)

    users = ret.ok_value
    return Result.ok({
        user.user.id: NotificationUserDTO(
            ulid=user.user.ulid,
            avatar=create_url(user.user.avatar),
            nickname=user.user.nickname,
        )
        for user in users
    })


@Result.shield_exception()
def get_user_enabled_types_data(user_id: int) -> Result[tuple[NotificationTypeNo, ...], FatalError]:
    repo = injector.get(UserInterface)
    ret = repo.bulk_get([user_id])
    if ret.is_err:
        return Result.err(ret.err_value)

    users = ret.ok_value
    if len(users) == 0:
        return Result.ok(())

    return Result.ok(get_enabled_types(users[0].notification))


@Result.shield_exception()
def get_follower_ids_data(followee_id: int, type_no: NotificationTypeNo) -> Result[list[int], FatalError]:
    repo = injector.get(FollowInterface)
    ids_ret = repo.get_ids(FollowFilterOption(followee_id=followee_id, is_active=True), FollowSortOption(), FollowPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    follows_ret = repo.bulk_get(ids)
    if follows_ret.is_err:
        return Result.err(follows_ret.err_value)

    follows = follows_ret.ok_value
    user_repo = injector.get(UserInterface)
    users_ret = user_repo.bulk_get([f.follower_id for f in follows])
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    return Result.ok([u.user.id for u in users if type_no in get_enabled_types(u.notification)])


@Result.shield_exception()
def create_notification_data(sender_id: int, receiver_id: int, type_no: NotificationTypeNo, object_id: int, object_type: NotificationObjectType) -> Result[None, FatalError]:
    if receiver_id != 0:
        if receiver_id == sender_id and type_no != NotificationTypeNo.VIEWS:
            return Result.ok(None)
        enabled_types_ret = get_user_enabled_types_data(receiver_id)
        if enabled_types_ret.is_err:
            return Result.err(enabled_types_ret.err_value)

        enabled_types = enabled_types_ret.ok_value
        if type_no not in enabled_types:
            return Result.ok(None)

    repo = injector.get(NotificationInterface)
    obj = NotificationData(
        id=0,
        ulid="",
        sender_id=sender_id,
        receiver_id=receiver_id,
        object_type=object_type,
        object_id=object_id,
        type_no=type_no,
        type_name=NotificationType[type_no.name],
        content=None,
    )
    save_ret = repo.bulk_save([obj])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    receiver_ids = [receiver_id]
    if receiver_id == 0:
        receiver_ids_ret = get_follower_ids_data(sender_id, type_no)
        if receiver_ids_ret.is_err:
            return Result.err(receiver_ids_ret.err_value)
        receiver_ids = receiver_ids_ret.ok_value

    new_ids = save_ret.ok_value
    objs_ret = repo.bulk_get(new_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    for o in objs:
        for id in receiver_ids:
            after_commit(partial(broadcast_create_notification, id, o.ulid))

    return Result.ok(None)


@Result.shield_exception()
def create_publish_notification_data(owner_id: int, type_no: NotificationTypeNo, object_id: int, object_type: NotificationObjectType) -> Result[None, FatalError]:
    repo = injector.get(NotificationInterface)
    ids_ret = repo.get_ids(FilterOption(type_no=type_no, object_type=object_type, object_ids=[object_id]), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        return Result.ok(None)

    create_ret = create_notification_data(owner_id, 0, type_no, object_id, object_type)
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_notification_data(object_type: NotificationObjectType, object_ids: list[int], type_no: NotificationTypeNo | None = None, sender_id: int = 0) -> Result[None, FatalError]:
    if len(object_ids) == 0:
        return Result.ok(None)

    repo = injector.get(NotificationInterface)
    ids_ret = repo.get_ids(FilterOption(type_no=type_no, object_type=object_type, object_ids=object_ids, sender_id=sender_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


def get_enabled_types(setting: UserNotificationData) -> tuple[NotificationTypeNo, ...]:
    enabled = {
        NotificationTypeNo.VIDEO: setting.is_video,
        NotificationTypeNo.AUDIO: setting.is_audio,
        NotificationTypeNo.BLOG: setting.is_blog,
        NotificationTypeNo.COMIC: setting.is_comic,
        NotificationTypeNo.PICTURE: setting.is_picture,
        NotificationTypeNo.CHAT: setting.is_chat,
        NotificationTypeNo.FOLLOW: setting.is_follow,
        NotificationTypeNo.LIKE: setting.is_like,
        NotificationTypeNo.REPOST: setting.is_like,
        NotificationTypeNo.REPLY: setting.is_reply,
        NotificationTypeNo.MENTION: setting.is_mention,
        NotificationTypeNo.VIEWS: setting.is_views,
        NotificationTypeNo.EXTEND: setting.is_chat,
        NotificationTypeNo.EXPIRE: setting.is_chat,
        NotificationTypeNo.RELATION: setting.is_relation,
        NotificationTypeNo.PRICE_UP: True,
        NotificationTypeNo.PRICE_DOWN: True,
    }
    return tuple(type_no for type_no, is_enabled in enabled.items() if is_enabled)

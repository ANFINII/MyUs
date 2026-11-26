from myus.domain.media.common import SortType
from myus.domain.relation.data import RelationData
from myus.domain.relation.interface import FilterOption, PageOption, RelationInterface, SortOption
from myus.domain.relation.validation import validate_paid, validate_parent
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FindError, ForbiddenError, NotFoundError, Result, WriteError
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.transaction import atomic_result
from ._convert import get_children_ids_data, get_paid_chat_ids_data, get_parents_data, get_relation_media_data, get_relations_data, save_relation_data
from ..dto.media import HomeDTO
from ..dto.relation import RelationDetailDTO, RelationChildrenDTO, RelationMediaDTO, RelationParentDTO
from ..media.core import get_videos, get_audios, get_blogs, get_comics, get_pictures, get_chats
from ..notification._convert import create_notification_data


@Result.shield_exception()
def get_media_relation(media_type: MediaType, ulid: str) -> Result[RelationDetailDTO, FindError]:
    media_ret = get_relation_media_data(media_type, ulid, True)
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    media = media_ret.ok_value
    if media is None:
        log.info("not found", media_type=media_type, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    paid_ret = get_paid_chat_ids_data([media.id] if media_type == MediaType.CHAT else [])
    if paid_ret.is_err:
        return Result.err(paid_ret.err_value)

    paid_ids = paid_ret.ok_value
    if media.id in paid_ids:
        return Result.ok(RelationDetailDTO(count=0, parents=[]))

    parents_ret = get_parents_data(media_type, media.id)
    if parents_ret.is_err:
        return Result.err(parents_ret.err_value)

    children_ret = get_children_ids_data(media_type, media.id)
    if children_ret.is_err:
        return Result.err(children_ret.err_value)

    parents = parents_ret.ok_value
    children = children_ret.ok_value
    return Result.ok(RelationDetailDTO(count=sum(len(ids) for ids in children.values()), parents=parents))


@Result.shield_exception()
def get_relation_children(user_id: int | None, media_type: MediaType, ulid: str) -> Result[RelationChildrenDTO, FindError]:
    media_ret = get_relation_media_data(media_type, ulid, True)
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    media = media_ret.ok_value
    if media is None:
        log.info("not found", media_type=media_type, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    children_ret = get_children_ids_data(media_type, media.id)
    if children_ret.is_err:
        return Result.err(children_ret.err_value)

    children = children_ret.ok_value
    videos_ret = get_videos("", sort_type=SortType.CREATED, media_ids=children[MediaType.VIDEO], limit=0)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios("", sort_type=SortType.CREATED, media_ids=children[MediaType.AUDIO], limit=0)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs("", sort_type=SortType.CREATED, media_ids=children[MediaType.BLOG], limit=0)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics("", sort_type=SortType.CREATED, media_ids=children[MediaType.COMIC], limit=0)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures("", sort_type=SortType.CREATED, media_ids=children[MediaType.PICTURE], limit=0)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats("", sort_type=SortType.CREATED, media_ids=children[MediaType.CHAT], limit=0)
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    videos, _ = videos_ret.ok_value
    audios, _ = audios_ret.ok_value
    blogs, _ = blogs_ret.ok_value
    comics, _ = comics_ret.ok_value
    pictures, _ = pictures_ret.ok_value
    chats, _ = chats_ret.ok_value
    return Result.ok(RelationChildrenDTO(
        is_owner=user_id == media.channel.owner_id,
        parent=RelationMediaDTO(media_type=media_type, ulid=media.ulid, title=media.title),
        children=HomeDTO(videos=videos, audios=audios, blogs=blogs, comics=comics, pictures=pictures, chats=chats),
    ))


@Result.shield_exception()
def get_manage_relation(user_id: int, media_type: MediaType, ulid: str) -> Result[list[RelationMediaDTO], AccessError]:
    media_ret = get_relation_media_data(media_type, ulid, None)
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    media = media_ret.ok_value
    if media is None:
        log.info("not found", media_type=media_type, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    if media.channel.owner_id != user_id:
        log.warning("owner mismatch", media_type=media_type, ulid=ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.mediaNotFound"))

    parents_ret = get_parents_data(media_type, media.id)
    if parents_ret.is_err:
        return Result.err(parents_ret.err_value)

    parents = parents_ret.ok_value
    return Result.ok(parents)


@Result.shield_exception()
def update_manage_relation(user_id: int, media_type: MediaType, ulid: str, parents: list[RelationParentDTO]) -> Result[None, WriteError]:
    media_ret = get_relation_media_data(media_type, ulid, None)
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    media = media_ret.ok_value
    if media is None:
        log.warning("not found", media_type=media_type, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    if media.channel.owner_id != user_id:
        log.warning("owner mismatch", media_type=media_type, ulid=ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.saveFailed"))

    paid_ret = get_paid_chat_ids_data([media.id] if media_type == MediaType.CHAT and len(parents) > 0 else [])
    if paid_ret.is_err:
        return Result.err(paid_ret.err_value)

    paid_ids = paid_ret.ok_value
    child_paid_ret = validate_paid(media.id in paid_ids)
    if child_paid_ret.is_err:
        return Result.err(child_paid_ret.err_value)

    objs: list[RelationData] = []
    owner_ids: dict[tuple[MediaType, int], int] = {}
    for parent_type, parent_ulid in dict.fromkeys((p.media_type, p.ulid) for p in parents):
        parent_ret = get_relation_media_data(parent_type, parent_ulid, True)
        if parent_ret.is_err:
            return Result.err(parent_ret.err_value)

        parent = parent_ret.ok_value
        if parent is None:
            log.warning("not found", media_type=parent_type, ulid=parent_ulid)
            return Result.err(NotFoundError("error.mediaNotFound"))

        parent_paid_ret = get_paid_chat_ids_data([parent.id] if parent_type == MediaType.CHAT else [])
        if parent_paid_ret.is_err:
            return Result.err(parent_paid_ret.err_value)

        parent_paid_ids = parent_paid_ret.ok_value
        is_paid_ret = validate_paid(parent.id in parent_paid_ids)
        if is_paid_ret.is_err:
            return Result.err(is_paid_ret.err_value)

        created_ret = validate_parent(parent.created, media.created)
        if created_ret.is_err:
            return Result.err(created_ret.err_value)

        objs.append(RelationData(id=0, parent_type=parent_type, parent_id=parent.id, child_type=media_type, child_id=media.id))
        owner_ids[(parent_type, parent.id)] = parent.channel.owner_id

    relations_ret = get_relations_data(FilterOption(child_type=media_type, child_ids=[media.id]))
    if relations_ret.is_err:
        return Result.err(relations_ret.err_value)

    relations = relations_ret.ok_value
    save_ret = atomic_result(lambda: save_relation_data([r.id for r in relations], objs))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    linked = {(r.parent_type, r.parent_id) for r in relations}
    for key, owner_id in owner_ids.items():
        if key in linked:
            continue

        notification_ret = create_notification_data(user_id, owner_id, NotificationTypeNo.DERIVE, media.id, NotificationObjectType(media_type.value))
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_relation(user_id: int, media_type: MediaType, ulid: str, child_type: MediaType, child_ulid: str) -> Result[None, AccessError]:
    media_ret = get_relation_media_data(media_type, ulid, None)
    if media_ret.is_err:
        return Result.err(media_ret.err_value)

    media = media_ret.ok_value
    if media is None:
        log.warning("not found", media_type=media_type, ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    if media.channel.owner_id != user_id:
        log.warning("owner mismatch", media_type=media_type, ulid=ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.deleteFailed"))

    child_ret = get_relation_media_data(child_type, child_ulid, None)
    if child_ret.is_err:
        return Result.err(child_ret.err_value)

    child = child_ret.ok_value
    if child is None:
        log.warning("not found", media_type=child_type, ulid=child_ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    repo = injector.get(RelationInterface)
    ids_ret = repo.get_ids(FilterOption(parent_type=media_type, parent_ids=[media.id], child_type=child_type, child_ids=[child.id]), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

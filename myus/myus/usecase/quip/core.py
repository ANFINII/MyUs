from dataclasses import replace
from datetime import datetime, timedelta
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.subscribe.interface import FilterOption as SubscribeFilterOption, PageOption as SubscribePageOption, SortOption as SubscribeSortOption, SubscribeInterface
from myus.domain.follow.interface import FilterOption as FollowFilterOption, FollowInterface, PageOption as FollowPageOption, SortOption as FollowSortOption
from myus.domain.quip.data import QuipData, QuipHashtagTrendData, QuipNoteData
from myus.domain.quip.interface import FilterOption, PageOption, QuipInterface, SortOption, SortType
from myus.domain.quip.bookmark.data import QuipBookmarkData
from myus.domain.quip.bookmark.interface import FilterOption as BookmarkFilterOption, PageOption as BookmarkPageOption, QuipBookmarkInterface, SortOption as BookmarkSortOption
from myus.domain.quip.repost.data import QuipRepostData
from myus.domain.quip.repost.interface import FilterOption as RepostFilterOption, PageOption as RepostPageOption, QuipRepostInterface, SortOption as RepostSortOption
from myus.domain.quip.validation import validate_image_count, validate_note, validate_note_count, validate_text
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.file import public_storage, delete_thumbnails
from myus.utils.functions.media import save_quip_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import convert_quip_upload, delete_quip_data, extract_hashtag_names, get_quip_data, get_quips_data, get_timeline_entries_data, save_quip_data
from .dto import QuipBookmarkDTO, QuipCreateDTO, QuipDTO, QuipPinDTO, QuipRepostDTO
from ..channel.core import get_channel_data
from ..like.convert import save_like_data
from ..media.metadata.hashtag.convert import normalize_name
from ..notification.convert import create_notification_data, delete_notification_data
from ..user.convert import get_author_data, get_author_map_data
from ..user.core import get_user_data
from ..user.dto import LikeDTO


QUIP_HASHTAG_TREND_DAYS = 7
QUIP_HASHTAG_TREND_LIMIT = 5


@Result.shield_exception()
def create_quip(user_id: int, input: QuipCreateDTO, images: list[UploadedFile]) -> Result[QuipDTO, WriteError]:
    count_ret = validate_image_count(len(images))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    upload_ret = validate_uploads([(i, ImageUpload.QUIP) for i in images])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    channel_id: int | None = None
    if input.channel_ulid:
        channel_ret = get_channel_data(input.channel_ulid)
        if channel_ret.is_err:
            return Result.err(channel_ret.err_value)

        channel = channel_ret.ok_value
        if channel is None or channel.archived_at is not None:
            return Result.err(NotFoundError("error.channelNotFound"))

        if channel.owner.id != user_id:
            log.warning("owner mismatch", channel_ulid=input.channel_ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.quipCreateFailed"))

        channel_id = channel.id

    parent: QuipData | None = None
    parent_id: int | None = None
    if input.parent_ulid:
        parent_ret = get_quip_data(input.parent_ulid)
        if parent_ret.is_err:
            return Result.err(parent_ret.err_value)

        parent = parent_ret.ok_value
        if parent is None or parent.parent_id is not None:
            return Result.err(NotFoundError("error.quipNotFound"))

        parent_id = parent.id

    author_ret = get_author_data(user_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    quip_images = [convert_quip_upload(save_quip_upload(i, author.ulid)) for i in images]
    new_quip = QuipData(
        id=0,
        ulid="",
        author_id=user_id,
        channel_id=channel_id,
        parent_id=parent_id,
        text=input.text,
        like_count=0,
        repost_count=0,
        reply_count=0,
        edited_at=None,
        pinned_at=None,
        deleted_at=None,
        created_at=datetime.min,
        updated_at=datetime.min,
        images=quip_images,
        notes=[],
        hashtags=extract_hashtag_names(input.text),
    )

    new_id_ret = save_quip_data(new_quip)
    if new_id_ret.is_err:
        return Result.err(new_id_ret.err_value)

    new_id = new_id_ret.ok_value
    objs_ret = get_quips_data([new_id], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    assert len(objs) > 0, "error.quipCreateFailed"

    if parent is not None:
        notification_ret = create_notification_data(user_id, parent.author_id, NotificationTypeNo.REPLY, new_id, NotificationObjectType.QUIP)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.QUIP.value, object_id=new_id)

    return Result.ok(objs[0])


@Result.shield_exception()
def list_quip(user_id: int | None, author_ulid: str, channel_ulid: str, parent_ulid: str, hashtag: str, search: str, limit: int, offset: int) -> Result[list[QuipDTO], FindError]:
    repo = injector.get(QuipInterface)
    author_id = 0
    if author_ulid:
        author_ret = get_user_data(ulid=author_ulid)
        if author_ret.is_err:
            return Result.err(author_ret.err_value)

        author = author_ret.ok_value
        if author is None:
            return Result.err(NotFoundError("error.userNotFound"))

        author_id = author.user.id

    channel_id = 0
    if channel_ulid:
        channel_ret = get_channel_data(channel_ulid)
        if channel_ret.is_err:
            return Result.err(channel_ret.err_value)

        channel = channel_ret.ok_value
        if channel is None:
            return Result.err(NotFoundError("error.channelNotFound"))

        channel_id = channel.id

    parent_id = 0
    if parent_ulid:
        parent_ret = get_quip_data(parent_ulid)
        if parent_ret.is_err:
            return Result.err(parent_ret.err_value)

        parent = parent_ret.ok_value
        if parent is None:
            return Result.err(NotFoundError("error.quipNotFound"))

        parent_id = parent.id

    is_parent = True if parent_id == 0 else None
    is_asc = parent_id != 0
    ids_ret = repo.get_ids(FilterOption(author_id=author_id, channel_ids=[channel_id] if channel_id else [], parent_id=parent_id, hashtag=normalize_name(hashtag) if hashtag else "", search=search, is_parent=is_parent), SortOption(is_asc=is_asc, is_pinned_first=author_id != 0 and not is_asc), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = get_quips_data(ids, user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def list_bookmark(user_id: int, limit: int, offset: int) -> Result[list[QuipDTO], FatalError]:
    repo = injector.get(QuipInterface)
    ids_ret = repo.get_ids(FilterOption(bookmark_user_id=user_id, is_parent=True), SortOption(sort_type=SortType.BOOKMARKED), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = get_quips_data(ids, user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def list_trend(user_id: int | None, limit: int, offset: int) -> Result[list[QuipDTO], FatalError]:
    repo = injector.get(QuipInterface)
    ids_ret = repo.get_ids(FilterOption(is_parent=True), SortOption(sort_type=SortType.TRENDING), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = get_quips_data(ids, user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def list_trend_hashtag() -> Result[list[QuipHashtagTrendData], FatalError]:
    repo = injector.get(QuipInterface)
    objs_ret = repo.get_trend_hashtags(timezone.now() - timedelta(days=QUIP_HASHTAG_TREND_DAYS), QUIP_HASHTAG_TREND_LIMIT)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def list_timeline(user_id: int, limit: int, offset: int) -> Result[list[QuipDTO], FatalError]:
    follow_repo = injector.get(FollowInterface)
    follow_ids_ret = follow_repo.get_ids(FollowFilterOption(follower_id=user_id, is_active=True), FollowSortOption(), FollowPageOption())
    if follow_ids_ret.is_err:
        return Result.err(follow_ids_ret.err_value)

    follow_ids = follow_ids_ret.ok_value
    follows_ret = follow_repo.bulk_get(follow_ids)
    if follows_ret.is_err:
        return Result.err(follows_ret.err_value)

    follows = follows_ret.ok_value
    author_ids = [user_id, *[f.followee_id for f in follows]]

    subscribe_repo = injector.get(SubscribeInterface)
    subscribe_ids_ret = subscribe_repo.get_ids(SubscribeFilterOption(user_id=user_id, is_active=True), SubscribeSortOption(), SubscribePageOption())
    if subscribe_ids_ret.is_err:
        return Result.err(subscribe_ids_ret.err_value)

    subscribe_ids = subscribe_ids_ret.ok_value
    subscribes_ret = subscribe_repo.bulk_get(subscribe_ids)
    if subscribes_ret.is_err:
        return Result.err(subscribes_ret.err_value)

    subscribes = subscribes_ret.ok_value
    channel_ids = [s.channel_id for s in subscribes]
    entries_ret = get_timeline_entries_data(author_ids, channel_ids, offset + limit)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value[offset:offset + limit]
    objs_ret = get_quips_data([e[0] for e in entries], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    reposter_map_ret = get_author_map_data(list({e[2] for e in entries if e[2] is not None}))
    if reposter_map_ret.is_err:
        return Result.err(reposter_map_ret.err_value)

    reposter_map = reposter_map_ret.ok_value
    data = [replace(o, reposter=reposter_map[e[2]], reposted_at=e[1]) if e[2] is not None else o for o, e in zip(objs, entries)]
    return Result.ok(data)


@Result.shield_exception()
def get_quip(user_id: int | None, quip_ulid: str) -> Result[QuipDTO, FindError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    objs_ret = get_quips_data([obj.id], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def update_quip(user_id: int, quip_ulid: str, text: str) -> Result[QuipDTO, WriteError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.quipUpdateFailed"))

    text_ret = validate_text(text, len(obj.images))
    if text_ret.is_err:
        return Result.err(text_ret.err_value)

    if text != obj.text:
        save_ret = save_quip_data(replace(obj, text=text, edited_at=timezone.now(), hashtags=extract_hashtag_names(text)))
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

    objs_ret = get_quips_data([obj.id], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def delete_quip(user_id: int, quip_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        repo = injector.get(QuipInterface)
        parents_ret = repo.bulk_get([obj.parent_id] if obj.parent_id is not None else [])
        if parents_ret.is_err:
            return Result.err(parents_ret.err_value)

        parents = parents_ret.ok_value
        if not any(p.author_id == user_id for p in parents):
            log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.quipDeleteFailed"))

    delete_ret = atomic_result(lambda: delete_quip_data(obj))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    image_paths = delete_ret.ok_value
    delete_thumbnails(image_paths, public_storage())
    return Result.ok(None)


@Result.shield_exception()
def create_quip_note(user_id: int, quip_ulid: str, text: str) -> Result[QuipDTO, WriteError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.noteCreateFailed"))

    count_ret = validate_note_count(len(obj.notes) + 1)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    new_note = QuipNoteData(id=0, ulid="", text=text, created_at=datetime.min)
    save_ret = save_quip_data(replace(obj, notes=[*obj.notes, new_note]))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    objs_ret = get_quips_data([obj.id], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def update_quip_note(user_id: int, quip_ulid: str, note_ulid: str, text: str) -> Result[QuipDTO, WriteError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.noteUpdateFailed"))

    notes = [n for n in obj.notes if n.ulid == note_ulid]
    if len(notes) == 0:
        return Result.err(NotFoundError("error.noteNotFound"))

    new_note = replace(notes[0], text=text)
    note_ret = validate_note(new_note)
    if note_ret.is_err:
        return Result.err(note_ret.err_value)

    save_ret = save_quip_data(replace(obj, notes=[new_note if n.ulid == note_ulid else n for n in obj.notes]))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    objs_ret = get_quips_data([obj.id], user_id)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def delete_quip_note(user_id: int, quip_ulid: str, note_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.noteDeleteFailed"))

    if all(n.ulid != note_ulid for n in obj.notes):
        return Result.err(NotFoundError("error.noteNotFound"))

    save_ret = save_quip_data(replace(obj, notes=[n for n in obj.notes if n.ulid != note_ulid]))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def repost_quip(user_id: int, quip_ulid: str) -> Result[QuipRepostDTO, WriteError]:
    repo = injector.get(QuipRepostInterface)
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id == user_id:
        return Result.err(ForbiddenError("error.repostSelf"))

    if obj.parent_id is not None:
        return Result.err(ValidationError("error.repostReply"))

    ids_ret = repo.get_ids(RepostFilterOption(user_id=user_id, quip_id=obj.id), RepostSortOption(), RepostPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_repost = len(ids) == 0
    if is_repost:
        save_ret = repo.bulk_save([QuipRepostData(id=0, user_id=user_id, quip_id=obj.id, created_at=datetime.min)])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    count_ret = repo.count(RepostFilterOption(quip_id=obj.id))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    if is_repost:
        create_ret = create_notification_data(user_id, obj.author_id, NotificationTypeNo.REPOST, obj.id, NotificationObjectType.QUIP)
        if create_ret.is_err:
            return Result.err(create_ret.err_value)
    else:
        delete_ret = delete_notification_data(NotificationObjectType.QUIP, [obj.id], NotificationTypeNo.REPOST, user_id)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    repost_count = count_ret.ok_value
    return Result.ok(QuipRepostDTO(repost_count=repost_count, is_repost=is_repost))


@Result.shield_exception()
def pin_quip(user_id: int, quip_ulid: str) -> Result[QuipPinDTO, WriteError]:
    repo = injector.get(QuipInterface)
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.author_id != user_id:
        log.warning("author mismatch", quip_ulid=quip_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.pinFailed"))

    if obj.parent_id is not None:
        return Result.err(ValidationError("error.pinReply"))

    ids_ret = repo.get_ids(FilterOption(author_id=user_id, is_pinned=True), SortOption(), PageOption())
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

    return Result.ok(QuipPinDTO(is_pinned=is_pinned))


@Result.shield_exception()
def bookmark_quip(user_id: int, quip_ulid: str) -> Result[QuipBookmarkDTO, WriteError]:
    repo = injector.get(QuipBookmarkInterface)
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    if obj.parent_id is not None:
        return Result.err(ValidationError("error.bookmarkReply"))

    ids_ret = repo.get_ids(BookmarkFilterOption(user_id=user_id, quip_id=obj.id), BookmarkSortOption(), BookmarkPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_bookmark = len(ids) == 0
    if is_bookmark:
        save_ret = repo.bulk_save([QuipBookmarkData(id=0, user_id=user_id, quip_id=obj.id, created_at=datetime.min)])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    return Result.ok(QuipBookmarkDTO(is_bookmark=is_bookmark))


@Result.shield_exception()
def like_quip(user_id: int, quip_ulid: str) -> Result[LikeDTO, FindError]:
    obj_ret = get_quip_data(quip_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    like_ret = save_like_data(LikeObjectType.QUIP, obj.id, user_id)
    if like_ret.is_err:
        return Result.err(like_ret.err_value)

    is_like, like_count = like_ret.ok_value
    if is_like:
        create_ret = create_notification_data(user_id, obj.author_id, NotificationTypeNo.LIKE, obj.id, NotificationObjectType.QUIP)
        if create_ret.is_err:
            return Result.err(create_ret.err_value)
    else:
        delete_ret = delete_notification_data(NotificationObjectType.QUIP, [obj.id], NotificationTypeNo.LIKE, user_id)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    return Result.ok(LikeDTO(like_count=like_count, is_like=is_like))

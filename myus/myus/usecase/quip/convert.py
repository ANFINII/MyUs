import re
from dataclasses import replace
from datetime import datetime
from django.utils import timezone
from myus.domain.channel.interface import ChannelInterface
from myus.domain.hashtag.validation import ALLOWED_PATTERN, HASHTAG_MAX_LENGTH
from myus.domain.quip.bookmark.interface import FilterOption as BookmarkFilterOption, PageOption as BookmarkPageOption, QuipBookmarkInterface, SortOption as BookmarkSortOption
from myus.domain.quip.data import QuipData, QuipImageData
from myus.domain.quip.interface import FilterOption, PageOption, QuipInterface, SortOption
from myus.domain.quip.repost.interface import FilterOption as RepostFilterOption, PageOption as RepostPageOption, QuipRepostInterface, SortOption as RepostSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.constants.upload import PictureUploadData
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.functions.common import create_url
from myus.utils.functions.file import create_thumbnail_url
from .dto import QuipChannelDTO, QuipDTO, QuipImageDTO, QuipNoteDTO
from ..media.metadata.hashtag.convert import normalize_name
from ..like.convert import get_liked_ids_data
from ..notification.convert import delete_notification_data
from ..user.convert import get_author_map_data


def convert_quip_upload(data: PictureUploadData) -> QuipImageData:
    return QuipImageData(
        id=0,
        image=data.image,
        format=data.format,
        width=data.width,
        height=data.height,
    )


@Result.shield_exception()
def get_quip_data(quip_ulid: str) -> Result[QuipData | None, FatalError]:
    if len(quip_ulid) == 0:
        return Result.ok(None)

    repo = injector.get(QuipInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=quip_ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", quip_ulid=quip_ulid)
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_quips_data(ids: list[int], user_id: int | None) -> Result[list[QuipDTO], FatalError]:
    repo = injector.get(QuipInterface)
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    author_map_ret = get_author_map_data(list({o.author_id for o in objs}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value

    channel_ids = list({o.channel_id for o in objs if o.channel_id is not None})
    channels_ret = injector.get(ChannelInterface).bulk_get(channel_ids)
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    channel_map = {c.id: QuipChannelDTO(ulid=c.ulid, avatar=create_url(c.avatar), name=c.name) for c in channels}

    parent_ids = list({o.parent_id for o in objs if o.parent_id is not None})
    parents_ret = repo.bulk_get(parent_ids)
    if parents_ret.is_err:
        return Result.err(parents_ret.err_value)

    parents = parents_ret.ok_value
    parent_ulid_map = {q.id: q.ulid for q in parents}

    liked_ids: set[int] = set()
    reposted_ids: set[int] = set()
    bookmarked_ids: set[int] = set()
    if user_id is not None:
        liked_ids_ret = get_liked_ids_data(LikeObjectType.QUIP, ids, user_id)
        if liked_ids_ret.is_err:
            return Result.err(liked_ids_ret.err_value)

        liked_quip_ids = liked_ids_ret.ok_value
        liked_ids = set(liked_quip_ids)

        reposted_ids_ret = get_reposted_ids_data(ids, user_id)
        if reposted_ids_ret.is_err:
            return Result.err(reposted_ids_ret.err_value)

        reposted_quip_ids = reposted_ids_ret.ok_value
        reposted_ids = set(reposted_quip_ids)

        bookmarked_ids_ret = get_bookmarked_ids_data(ids, user_id)
        if bookmarked_ids_ret.is_err:
            return Result.err(bookmarked_ids_ret.err_value)

        bookmarked_quip_ids = bookmarked_ids_ret.ok_value
        bookmarked_ids = set(bookmarked_quip_ids)

    data = [
        QuipDTO(
            ulid=o.ulid,
            parent_ulid=parent_ulid_map.get(o.parent_id) if o.parent_id is not None else None,
            text=o.text,
            like_count=o.like_count,
            repost_count=o.repost_count,
            reply_count=o.reply_count,
            is_like=o.id in liked_ids,
            is_repost=o.id in reposted_ids,
            is_bookmark=o.id in bookmarked_ids,
            reposted_at=None,
            edited_at=o.edited_at,
            pinned_at=o.pinned_at,
            created_at=o.created_at,
            updated_at=o.updated_at,
            author=author_map[o.author_id],
            images=[QuipImageDTO(thumbnail=create_thumbnail_url(i.image), image=create_url(i.image), width=i.width, height=i.height) for i in o.images],
            notes=[QuipNoteDTO(ulid=n.ulid, text=n.text, created_at=n.created_at) for n in o.notes],
            channel=channel_map.get(o.channel_id) if o.channel_id is not None else None,
            reposter=None,
        ) for o in objs
    ]
    return Result.ok(data)


@Result.shield_exception()
def get_bookmarked_ids_data(quip_ids: list[int], user_id: int) -> Result[list[int], FatalError]:
    if len(quip_ids) == 0:
        return Result.ok([])

    repo = injector.get(QuipBookmarkInterface)
    ids_ret = repo.get_ids(BookmarkFilterOption(user_id=user_id, quip_ids=quip_ids), BookmarkSortOption(), BookmarkPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok([o.quip_id for o in objs])


@Result.shield_exception()
def get_reposted_ids_data(quip_ids: list[int], user_id: int) -> Result[list[int], FatalError]:
    if len(quip_ids) == 0:
        return Result.ok([])

    repo = injector.get(QuipRepostInterface)
    ids_ret = repo.get_ids(RepostFilterOption(user_id=user_id, quip_ids=quip_ids), RepostSortOption(), RepostPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok([o.quip_id for o in objs])


@Result.shield_exception()
def get_timeline_entries_data(author_ids: list[int], channel_ids: list[int], window: int) -> Result[list[tuple[int, datetime, int | None]], FatalError]:
    repo = injector.get(QuipInterface)
    repost_repo = injector.get(QuipRepostInterface)
    quip_ids_ret = repo.get_ids(FilterOption(author_ids=author_ids, channel_ids=channel_ids, is_parent=True), SortOption(), PageOption(limit=window))
    if quip_ids_ret.is_err:
        return Result.err(quip_ids_ret.err_value)

    quip_ids = quip_ids_ret.ok_value
    quips_ret = repo.bulk_get(quip_ids)
    if quips_ret.is_err:
        return Result.err(quips_ret.err_value)

    quips = quips_ret.ok_value
    repost_ids_ret = repost_repo.get_ids(RepostFilterOption(user_ids=author_ids), RepostSortOption(), RepostPageOption(limit=window))
    if repost_ids_ret.is_err:
        return Result.err(repost_ids_ret.err_value)

    repost_ids = repost_ids_ret.ok_value
    reposts_ret = repost_repo.bulk_get(repost_ids)
    if reposts_ret.is_err:
        return Result.err(reposts_ret.err_value)

    reposts = reposts_ret.ok_value
    reposted_quips_ret = repo.bulk_get(list({r.quip_id for r in reposts}))
    if reposted_quips_ret.is_err:
        return Result.err(reposted_quips_ret.err_value)

    reposted_quips = reposted_quips_ret.ok_value
    visible_ids = {q.id for q in reposted_quips if q.deleted_at is None and q.parent_id is None}
    entries: dict[int, tuple[datetime, int | None]] = {q.id: (q.created_at, None) for q in quips}
    for r in reposts:
        entry = entries.get(r.quip_id)
        if r.quip_id in visible_ids and (entry is None or r.created_at > entry[0]):
            entries[r.quip_id] = (r.created_at, r.user_id)

    sorted_entries = sorted(entries.items(), key=lambda e: e[1][0], reverse=True)
    return Result.ok([(quip_id, time, reposter_id) for quip_id, (time, reposter_id) in sorted_entries])


@Result.shield_exception()
def save_quip_data(data: QuipData) -> Result[int, FatalError]:
    repo = injector.get(QuipInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(ids[0] if len(ids) > 0 else data.id)


@Result.shield_exception()
def delete_quip_data(data: QuipData) -> Result[list[str], FatalError]:
    repo = injector.get(QuipInterface)
    reply_ids_ret = repo.get_ids(FilterOption(parent_id=data.id), SortOption(), PageOption())
    if reply_ids_ret.is_err:
        return Result.err(reply_ids_ret.err_value)

    reply_ids = reply_ids_ret.ok_value
    replies_ret = repo.bulk_get(reply_ids)
    if replies_ret.is_err:
        return Result.err(replies_ret.err_value)

    replies = replies_ret.ok_value
    deleted_at = timezone.now()
    save_ret = repo.bulk_save([replace(o, deleted_at=deleted_at) for o in [data, *replies]])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.QUIP, [data.id, *reply_ids])
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    image_paths = [i.image for o in [data, *replies] for i in o.images]
    return Result.ok(image_paths)


HASHTAG_PATTERN = re.compile(r"#([^\s#]+)")


def extract_hashtag_names(text: str) -> list[str]:
    names = [normalize_name(m) for m in HASHTAG_PATTERN.findall(text)]
    valid = [n for n in names if len(n) <= HASHTAG_MAX_LENGTH and ALLOWED_PATTERN.match(n) is not None]
    return list(dict.fromkeys(valid))

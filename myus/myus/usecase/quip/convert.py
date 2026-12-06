from dataclasses import replace
from django.utils import timezone
from myus.domain.channel.interface import ChannelInterface
from myus.domain.quip.data import QuipData, QuipImageData
from myus.domain.quip.interface import FilterOption, PageOption, QuipInterface, SortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.constants.upload import PictureUploadData
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.functions.common import create_url
from .dto import QuipChannelDTO, QuipDTO, QuipImageDTO, QuipNoteDTO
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

    liked_ids: set[int] = set()
    if user_id is not None:
        liked_ids_ret = get_liked_ids_data(LikeObjectType.QUIP, ids, user_id)
        if liked_ids_ret.is_err:
            return Result.err(liked_ids_ret.err_value)

        liked_quip_ids = liked_ids_ret.ok_value
        liked_ids = set(liked_quip_ids)

    data = [
        QuipDTO(
            ulid=o.ulid,
            text=o.text,
            like_count=o.like_count,
            is_like=o.id in liked_ids,
            created_at=o.created_at,
            updated_at=o.updated_at,
            author=author_map[o.author_id],
            images=[QuipImageDTO(image=create_url(i.image), width=i.width, height=i.height) for i in o.images],
            notes=[QuipNoteDTO(ulid=n.ulid, text=n.text, created_at=n.created_at) for n in o.notes],
            channel=channel_map.get(o.channel_id) if o.channel_id is not None else None,
        ) for o in objs
    ]
    return Result.ok(data)


@Result.shield_exception()
def save_quip_data(data: QuipData) -> Result[int, FatalError]:
    repo = injector.get(QuipInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(ids[0])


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

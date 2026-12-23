from django.utils import timezone
from myus.domain.channel.data import ChannelData
from myus.domain.channel.interface import ChannelInterface
from myus.domain.subscribe.interface import FilterOption, PageOption, SortOption, SubscribeInterface
from myus.domain.user.ban import is_ban_hidden
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, NotFoundError, Result, ValidationError
from myus.utils.functions.transaction import atomic_result
from .convert import save_subscribe_data
from .dto import SubscribeDTO
from ..channel.core import get_channel_data


@Result.shield_exception()
def get_subscribe_channels(user_id: int) -> Result[list[ChannelData], FatalError]:
    channel_repo = injector.get(ChannelInterface)
    repo = injector.get(SubscribeInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, is_active=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    subscribe_ids = ids_ret.ok_value
    if len(subscribe_ids) == 0:
        return Result.ok([])

    objs_ret = repo.bulk_get(subscribe_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    channel_ids = [s.channel_id for s in objs]
    channels_ret = channel_repo.bulk_get(channel_ids)
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    return Result.ok([c for c in channels if c.archived_at is None and not is_ban_hidden(c.owner.banned_at, timezone.now())])


@Result.shield_exception()
def upsert_subscribe(user_id: int, channel_ulid: str, is_subscribe: bool) -> Result[SubscribeDTO, NotFoundError | ValidationError | FatalError]:
    repo = injector.get(SubscribeInterface)
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if is_subscribe and channel.owner.id == user_id:
        return Result.err(ValidationError("error.subscribeOwner"))

    ids_ret = repo.get_ids(FilterOption(user_id=user_id, channel_id=channel.id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0] if len(objs) > 0 else None

    save_ret = atomic_result(lambda: save_subscribe_data(user_id, channel, obj, is_subscribe))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    subscriber_count = save_ret.ok_value
    return Result.ok(SubscribeDTO(subscriber_count=subscriber_count, is_subscribe=is_subscribe))

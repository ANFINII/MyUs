from django.utils import timezone
from myus.domain.channel.interface import ChannelInterface, FilterOption as ChannelFilterOption, PageOption as ChannelPageOption, SortOption as ChannelSortOption
from myus.domain.user.ban import is_ban_hidden
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.functions.media import shrink_avatar


@Result.shield_exception()
def get_user_data(user_id: int = 0, ulid: str = "") -> Result[UserAllData | None, FatalError]:
    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(id=user_id, ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_visible_user_data(ulid: str) -> Result[UserAllData | None, FatalError]:
    obj_ret = get_user_data(ulid=ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None or is_ban_hidden(obj.user.banned_at, timezone.now()):
        return Result.ok(None)

    return Result.ok(obj)


@Result.shield_exception()
def shrink_avatars() -> Result[int, FatalError]:
    user_repo = injector.get(UserInterface)
    user_ids_ret = user_repo.get_ids(FilterOption(), SortOption(is_asc=True), PageOption())
    if user_ids_ret.is_err:
        return Result.err(user_ids_ret.err_value)

    user_ids = user_ids_ret.ok_value
    users_ret = user_repo.bulk_get(user_ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    channel_repo = injector.get(ChannelInterface)
    channel_ids_ret = channel_repo.get_ids(ChannelFilterOption(), ChannelSortOption(), ChannelPageOption())
    if channel_ids_ret.is_err:
        return Result.err(channel_ids_ret.err_value)

    channel_ids = channel_ids_ret.ok_value
    channels_ret = channel_repo.bulk_get(channel_ids)
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    users = users_ret.ok_value
    channels = channels_ret.ok_value
    paths = {obj.user.avatar for obj in users} | {obj.avatar for obj in channels}
    return Result.ok(sum(shrink_avatar(path) for path in paths))

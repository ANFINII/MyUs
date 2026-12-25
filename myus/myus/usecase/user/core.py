from django.utils import timezone
from myus.domain.user.ban import is_ban_hidden
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.functions.media import shrink_banner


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
def shrink_banners() -> Result[int, FatalError]:
    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(), SortOption(is_asc=True), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(sum(shrink_banner(obj.mypage.banner) for obj in objs))

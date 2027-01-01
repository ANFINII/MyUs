from myus.domain.follow.interface import FilterOption, FollowInterface, PageOption, SortOption
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, InputError, NotFoundError, Result, ValidationError
from myus.utils.enum.user import FollowSort
from myus.utils.functions.transaction import atomic_result
from .convert import convert_follow_user, follow_sort_option, save_follow_data
from .dto import FollowDTO, FollowUserDTO
from ..user.core import get_user_data


@Result.shield_exception()
def get_followees(user_id: int, search: str, sort: FollowSort, is_mutual: bool, limit: int, offset: int) -> Result[tuple[list[FollowUserDTO], int], FatalError]:
    repo = injector.get(FollowInterface)
    user_repo = injector.get(UserInterface)
    filter = FilterOption(follower_id=user_id, is_active=True, is_mutual=is_mutual, search=search)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, follow_sort_option(sort), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    followee_ids = [f.followee_id for f in objs]
    users_ret = user_repo.bulk_get(followee_ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    data = [convert_follow_user(u) for u in users]
    return Result.ok((data, total))


@Result.shield_exception()
def get_followers(user_id: int, search: str, sort: FollowSort, is_mutual: bool, limit: int, offset: int) -> Result[tuple[list[FollowUserDTO], int], FatalError]:
    repo = injector.get(FollowInterface)
    user_repo = injector.get(UserInterface)
    filter = FilterOption(followee_id=user_id, is_active=True, is_mutual=is_mutual, search=search)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, follow_sort_option(sort), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    follower_ids = [f.follower_id for f in objs]
    users_ret = user_repo.bulk_get(follower_ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    data = [convert_follow_user(u) for u in users]
    return Result.ok((data, total))


@Result.shield_exception()
def upsert_follow(follower: UserAllData, ulid: str, is_follow: bool) -> Result[FollowDTO, InputError]:
    repo = injector.get(FollowInterface)
    followee_ret = get_user_data(ulid=ulid)
    if followee_ret.is_err:
        return Result.err(followee_ret.err_value)

    followee = followee_ret.ok_value
    if followee is None:
        return Result.err(NotFoundError("error.userNotFound"))

    follower_id = follower.user.id
    followee_id = followee.user.id
    if follower_id == followee_id:
        return Result.err(ValidationError("error.followSelf"))

    follow_ids_ret = repo.get_ids(FilterOption(follower_id=follower_id, followee_id=followee_id), SortOption(), PageOption())
    if follow_ids_ret.is_err:
        return Result.err(follow_ids_ret.err_value)

    follow_ids = follow_ids_ret.ok_value
    objs_ret = repo.bulk_get(follow_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0] if len(objs) > 0 else None

    save_ret = atomic_result(lambda: save_follow_data(follower, followee, obj, is_follow))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    follower_count = save_ret.ok_value
    return Result.ok(FollowDTO(follower_count=follower_count, is_follow=is_follow))

from django.utils import timezone
from myus.domain.like.data import LikeData
from myus.domain.like.interface import FilterOption, LikeInterface, PageOption, SortOption
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import MediaType


@Result.shield_exception()
def is_media_liked_data(media_type: MediaType, media_id: int, user_id: int) -> Result[bool, FatalError]:
    repo = injector.get(LikeInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, object_type=LikeObjectType(media_type.value), object_id=media_id), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(len(ids) > 0)


@Result.shield_exception()
def get_liked_ids_data(object_type: LikeObjectType, object_ids: list[int], user_id: int) -> Result[list[int], FatalError]:
    if len(object_ids) == 0:
        return Result.ok([])

    repo = injector.get(LikeInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, object_type=object_type, object_ids=object_ids), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok([o.object_id for o in objs])


@Result.shield_exception()
def save_like_data(object_type: LikeObjectType, object_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
    repo = injector.get(LikeInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id, object_type=object_type, object_id=object_id), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_like = len(ids) == 0
    if is_like:
        save_ret = repo.bulk_save([LikeData(id=0, user_id=user_id, object_type=object_type, object_id=object_id, created_at=timezone.now())])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    count_ret = repo.count(FilterOption(object_type=object_type, object_id=object_id))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    like_count = count_ret.ok_value
    return Result.ok((is_like, like_count))

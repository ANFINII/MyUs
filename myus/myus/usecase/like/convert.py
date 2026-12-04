from django.utils import timezone
from myus.domain.comment_like.data import CommentLikeData
from myus.domain.comment_like.interface import CommentLikeInterface, FilterOption as CommentLikeFilterOption, PageOption as CommentLikePageOption, SortOption as CommentLikeSortOption
from myus.domain.media_like.data import MediaLikeData
from myus.domain.media_like.interface import FilterOption as MediaLikeFilterOption, MediaLikeInterface, PageOption as MediaLikePageOption, SortOption as MediaLikeSortOption
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType


@Result.shield_exception()
def is_media_liked_data(media_type: MediaType, media_id: int, user_id: int) -> Result[bool, FatalError]:
    repo = injector.get(MediaLikeInterface)
    ids_ret = repo.get_ids(MediaLikeFilterOption(user_id=user_id, media_type=media_type, object_id=media_id), MediaLikeSortOption(), MediaLikePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(len(ids) > 0)


@Result.shield_exception()
def save_media_like_data(media_type: MediaType, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
    repo = injector.get(MediaLikeInterface)
    ids_ret = repo.get_ids(MediaLikeFilterOption(user_id=user_id, media_type=media_type, object_id=media_id), MediaLikeSortOption(), MediaLikePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_like = len(ids) == 0
    if is_like:
        save_ret = repo.bulk_save([MediaLikeData(id=0, user_id=user_id, media_type=media_type, object_id=media_id, created_at=timezone.now())])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    count_ret = repo.count(MediaLikeFilterOption(media_type=media_type, object_id=media_id))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    like_count = count_ret.ok_value
    return Result.ok((is_like, like_count))


@Result.shield_exception()
def get_comment_liked_ids_data(comment_ids: list[int], user_id: int) -> Result[list[int], FatalError]:
    if len(comment_ids) == 0:
        return Result.ok([])

    repo = injector.get(CommentLikeInterface)
    ids_ret = repo.get_ids(CommentLikeFilterOption(user_id=user_id, comment_ids=comment_ids), CommentLikeSortOption(), CommentLikePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok([o.comment_id for o in objs])


@Result.shield_exception()
def save_comment_like_data(comment_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
    repo = injector.get(CommentLikeInterface)
    ids_ret = repo.get_ids(CommentLikeFilterOption(user_id=user_id, comment_id=comment_id), CommentLikeSortOption(), CommentLikePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_like = len(ids) == 0
    if is_like:
        save_ret = repo.bulk_save([CommentLikeData(id=0, user_id=user_id, comment_id=comment_id, created_at=timezone.now())])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    count_ret = repo.count(CommentLikeFilterOption(comment_id=comment_id))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    like_count = count_ret.ok_value
    return Result.ok((is_like, like_count))

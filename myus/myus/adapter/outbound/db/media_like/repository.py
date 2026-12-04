from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import MediaLike
from myus.domain.media_like.data import MediaLikeData
from myus.domain.media_like.interface import FilterOption, MediaLikeInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


MEDIA_LIKE_FIELDS = ["user_id", "media_type", "object_id"]


def filter_queryset(filter: FilterOption) -> QuerySet[MediaLike]:
    q_list: list[Q] = []
    if filter.user_id:
        q_list.append(Q(user_id=filter.user_id))
    if filter.media_type is not None:
        q_list.append(Q(media_type=filter.media_type))
    if filter.object_id:
        q_list.append(Q(object_id=filter.object_id))

    return MediaLike.objects.filter(*q_list)


class MediaLikeRepository(MediaLikeInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = filter_queryset(filter).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[MediaLikeData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(MediaLike.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[MediaLikeData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, MEDIA_LIKE_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)

        MediaLike.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        return Result.ok(filter_queryset(filter).count())

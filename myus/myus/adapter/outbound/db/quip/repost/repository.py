from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import QuipRepost
from myus.domain.quip.repost.data import QuipRepostData
from myus.domain.quip.repost.interface import FilterOption, PageOption, QuipRepostInterface, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import filter_ban_visible, get_save_new_ids, page_queryset, sort_ids


QUIP_REPOST_FIELDS = ["user_id", "quip_id"]


def filter_queryset(filter: FilterOption) -> QuerySet[QuipRepost]:
    q_list: list[Q] = [filter_ban_visible("user"), filter_ban_visible("quip__author")]
    if filter.user_id:
        q_list.append(Q(user_id=filter.user_id))
    if filter.user_ids:
        q_list.append(Q(user_id__in=filter.user_ids))
    if filter.quip_id:
        q_list.append(Q(quip_id=filter.quip_id))
    if filter.quip_ids:
        q_list.append(Q(quip_id__in=filter.quip_ids))
    return QuipRepost.objects.filter(*q_list)


class QuipRepostRepository(QuipRepostInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = filter_queryset(filter).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[QuipRepostData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(QuipRepost.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[QuipRepostData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, QUIP_REPOST_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)

        QuipRepost.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        return Result.ok(filter_queryset(filter).count())

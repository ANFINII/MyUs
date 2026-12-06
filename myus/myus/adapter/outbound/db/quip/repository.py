from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import Quip
from myus.domain.quip.data import QuipData
from myus.domain.quip.interface import FilterOption, PageOption, QuipInterface, SortOption
from myus.domain.quip.validation import validate
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, like_count_expression, page_queryset, sort_ids


QUIP_FIELDS = ["author_id", "channel_id", "parent_id", "text", "deleted_at", "updated_at"]


class QuipRepository(QuipInterface):
    def queryset(self) -> QuerySet[Quip]:
        return Quip.objects.select_related("author", "channel", "parent").annotate(like_count=like_count_expression(LikeObjectType.QUIP))

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.id:
            q_list.append(Q(id=filter.id))
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if filter.author_id:
            q_list.append(Q(author_id=filter.author_id))
        if filter.author_ids and filter.channel_ids:
            q_list.append(Q(author_id__in=filter.author_ids) | Q(channel_id__in=filter.channel_ids))
        elif filter.author_ids:
            q_list.append(Q(author_id__in=filter.author_ids))
        elif filter.channel_ids:
            q_list.append(Q(channel_id__in=filter.channel_ids))
        if filter.parent_id:
            q_list.append(Q(parent_id=filter.parent_id))
        if filter.is_parent is not None:
            q_list.append(Q(parent__isnull=filter.is_parent))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Quip.objects.filter(deleted_at__isnull=True, *q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[QuipData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[QuipData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, QUIP_FIELDS)

        return Result.ok(new_ids)

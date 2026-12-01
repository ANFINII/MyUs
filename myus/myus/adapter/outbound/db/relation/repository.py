from django.db.models import Q
from myus.db.models.metadata import MediaRelation
from myus.domain.relation.data import RelationData
from myus.domain.relation.interface import FilterOption, PageOption, RelationInterface, SortOption
from myus.domain.relation.validation import validate, validate_count
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


RELATION_FIELDS = ["parent_type", "parent_id", "child_type", "child_id"]


class RelationRepository(RelationInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.parent_type is not None:
            q_list.append(Q(parent_type=filter.parent_type))
        if len(filter.parent_ids) > 0:
            q_list.append(Q(parent_id__in=filter.parent_ids))
        if filter.child_type is not None:
            q_list.append(Q(child_type=filter.child_type))
        if len(filter.child_ids) > 0:
            q_list.append(Q(child_id__in=filter.child_ids))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = MediaRelation.objects.filter(*q_list).order_by(order_by_key, "id" if sort.is_asc else "-id")
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[RelationData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(MediaRelation.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[RelationData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        errors += [ret.err_value.message for ret in [validate_count(objs)] if ret.is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, RELATION_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        MediaRelation.objects.filter(id__in=ids).delete()
        return Result.ok(None)

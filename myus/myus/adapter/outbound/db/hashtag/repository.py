from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.metadata import Hashtag
from myus.domain.hashtag.data import HashtagData
from myus.domain.hashtag.interface import FilterOption, HashtagInterface, PageOption, SortOption
from myus.domain.hashtag.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


HASHTAG_FIELDS = ["name"]


class HashtagRepository(HashtagInterface):
    def queryset(self) -> QuerySet[Hashtag]:
        return Hashtag.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if len(filter.ulids) > 0:
            q_list.append(Q(ulid__in=filter.ulids))
        if len(filter.names) > 0:
            q_list.append(Q(name__in=filter.names))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Hashtag.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[HashtagData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[HashtagData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, HASHTAG_FIELDS)

        return Result.ok(new_ids)

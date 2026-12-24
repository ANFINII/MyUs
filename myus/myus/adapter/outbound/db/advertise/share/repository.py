from django.db.models import Q
from myus.db.models.advertise import AdvertiseShare
from myus.domain.advertise.share.data import AdvertiseShareData
from myus.domain.advertise.share.interface import AdvertiseShareInterface, FilterOption, PageOption, SortOption
from myus.domain.advertise.share.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


ADVERTISE_SHARE_FIELDS = ["external_id", "transferred_at"]


class AdvertiseShareRepository(AdvertiseShareInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.user_id != 0:
            q_list.append(Q(user_id=filter.user_id))
        if filter.is_transferred is not None:
            q_list.append(Q(transferred_at__isnull=not filter.is_transferred))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = AdvertiseShare.objects.filter(*q_list).order_by(order_by_key, "id")
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseShareData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AdvertiseShare.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AdvertiseShareData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ADVERTISE_SHARE_FIELDS)

        return Result.ok(new_ids)

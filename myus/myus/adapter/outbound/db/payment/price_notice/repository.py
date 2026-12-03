from django.db.models import Q
from myus.db.models.payment import PriceNotice
from myus.domain.payment.price_notice.data import PriceNoticeData
from myus.domain.payment.price_notice.interface import FilterOption, PageOption, SortOption, PriceNoticeInterface
from myus.domain.payment.price_notice.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


PRICE_NOTICE_FIELDS = ["subscription_id", "price_id"]


class PriceNoticeRepository(PriceNoticeInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.subscription_id != 0:
            q_list.append(Q(subscription_id=filter.subscription_id))
        if filter.price_id != 0:
            q_list.append(Q(price_id=filter.price_id))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = PriceNotice.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[PriceNoticeData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(PriceNotice.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[PriceNoticeData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, PRICE_NOTICE_FIELDS)

        return Result.ok(new_ids)

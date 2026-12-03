from django.db.models import Q
from myus.db.models.payment import Subscription
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.interface import FilterOption, PageOption, SortOption, SubscriptionInterface
from myus.domain.payment.subscription.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


SUBSCRIPTION_FIELDS = ["payment_customer_id", "external_id", "price_id", "status", "started_at", "period_ends_at", "canceled_at", "last_event_at"]


class SubscriptionRepository(SubscriptionInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.customer_user_id != 0:
            q_list.append(Q(payment_customer__user_id=filter.customer_user_id))
        if len(filter.provider) > 0:
            q_list.append(Q(payment_customer__provider=filter.provider))
        if len(filter.external_id) > 0:
            q_list.append(Q(external_id=filter.external_id))
        if filter.product_type is not None:
            q_list.append(Q(price__product__type=filter.product_type))
        if len(filter.product_ids) > 0:
            q_list.append(Q(price__product_id__in=filter.product_ids))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Subscription.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[SubscriptionData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(Subscription.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[SubscriptionData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, SUBSCRIPTION_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        Subscription.objects.filter(id__in=ids).delete()
        return Result.ok(None)

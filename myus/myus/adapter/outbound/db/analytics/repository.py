from django.db.models import F, Q
from myus.db.models.analytics import AnalyticsCount
from myus.domain.analytics.data import AnalyticsCountData
from myus.domain.analytics.interface import FilterOption, PageOption, SortOption, AnalyticsCountInterface
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data
from ..common import page_queryset, sort_ids


class AnalyticsCountRepository(AnalyticsCountInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.owner_id != 0:
            q_list.append(Q(owner_id=filter.owner_id))
        if len(filter.metrics) > 0:
            q_list.append(Q(metric__in=filter.metrics))
        if filter.counted_from is not None:
            q_list.append(Q(counted_on__gte=filter.counted_from))
        if filter.counted_to is not None:
            q_list.append(Q(counted_on__lte=filter.counted_to))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = AnalyticsCount.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsCountData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsCount.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def save_count(self, obj: AnalyticsCountData) -> Result[None, FatalError]:
        model, _ = AnalyticsCount.objects.get_or_create(
            object_type=obj.object_type.value,
            object_id=obj.object_id,
            metric=obj.metric.value,
            counted_on=obj.counted_on,
            defaults={"owner_id": obj.owner_id},
        )
        AnalyticsCount.objects.filter(id=model.id).update(count=F("count") + obj.count)
        return Result.ok(None)

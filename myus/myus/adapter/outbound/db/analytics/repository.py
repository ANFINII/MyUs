from django.db.models import F, Q, Sum
from django.db.models.query import QuerySet
from myus.db.models.analytics import AnalyticsCount
from myus.domain.analytics.data import AnalyticsCountData, AnalyticsDayTotalData, AnalyticsObjectTotalData, AnalyticsSourceTotalData
from myus.domain.analytics.interface import FilterOption, PageOption, SortOption, AnalyticsCountInterface
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from ._convert import convert_data
from ..common import page_queryset, sort_ids


class AnalyticsCountRepository(AnalyticsCountInterface):
    def queryset(self, filter: FilterOption) -> QuerySet[AnalyticsCount]:
        q_list: list[Q] = []
        if filter.owner_id != 0:
            q_list.append(Q(owner_id=filter.owner_id))
        if filter.object_id != 0:
            q_list.append(Q(object_id=filter.object_id))
        if len(filter.object_types) > 0:
            q_list.append(Q(object_type__in=filter.object_types))
        if len(filter.metrics) > 0:
            q_list.append(Q(metric__in=filter.metrics))
        if filter.counted_from is not None:
            q_list.append(Q(counted_on__gte=filter.counted_from))
        if filter.counted_to is not None:
            q_list.append(Q(counted_on__lte=filter.counted_to))

        return AnalyticsCount.objects.filter(*q_list)

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = self.queryset(filter).order_by(order_by_key)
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
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        rows = self.queryset(filter).values("metric", "counted_on").annotate(total=Sum("count")).order_by("counted_on", "metric")
        return Result.ok([AnalyticsDayTotalData(metric=AnalyticsMetric(row["metric"]), count=row["total"], counted_on=row["counted_on"]) for row in rows])

    @Result.shield_exception()
    def sum_by_object(self, filter: FilterOption, page: PageOption) -> Result[list[AnalyticsObjectTotalData], FatalError]:
        qs = self.queryset(filter).values("object_type", "object_id").annotate(total=Sum("count")).order_by("-total", "object_id")
        rows = qs[page.offset:page.offset + page.limit] if page.limit != 0 else qs[page.offset:]
        return Result.ok([AnalyticsObjectTotalData(object_type=AnalyticsObjectType(row["object_type"]), object_id=row["object_id"], count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_by_source(self, filter: FilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        rows = self.queryset(filter).exclude(source="").values("source").annotate(total=Sum("count")).order_by("-total", "source")
        return Result.ok([AnalyticsSourceTotalData(source=AnalyticsSource(row["source"]), count=row["total"]) for row in rows])

    @Result.shield_exception()
    def save_count(self, obj: AnalyticsCountData) -> Result[None, FatalError]:
        model, _ = AnalyticsCount.objects.get_or_create(
            object_type=obj.object_type.value,
            object_id=obj.object_id,
            metric=obj.metric.value,
            source=obj.source.value if obj.source is not None else "",
            position=obj.position,
            counted_on=obj.counted_on,
            defaults={"owner_id": obj.owner_id},
        )
        AnalyticsCount.objects.filter(id=model.id).update(count=F("count") + obj.count)
        return Result.ok(None)

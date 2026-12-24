from django.db.models import F, Q, Sum
from django.db.models.query import QuerySet
from myus.db.models.analytics import AnalyticsDaily
from myus.domain.analytics.data import AnalyticsDayTotalData
from myus.domain.analytics.daily.data import AnalyticsDailyData, AnalyticsObjectTotalData, AnalyticsPositionTotalData, AnalyticsSourceTotalData, AnalyticsSourceDayTotalData
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from ._convert import convert_data
from ...common import page_queryset, sort_ids


class AnalyticsDailyRepository(AnalyticsDailyInterface):
    def queryset(self, filter: FilterOption) -> QuerySet[AnalyticsDaily]:
        q_list: list[Q] = []
        if filter.owner_id != 0:
            q_list.append(Q(analytics__owner_id=filter.owner_id))
        if filter.channel_id != 0:
            q_list.append(Q(analytics__channel_id=filter.channel_id))
        if filter.object_id != 0:
            q_list.append(Q(analytics__object_id=filter.object_id))
        if len(filter.object_types) > 0:
            q_list.append(Q(analytics__object_type__in=filter.object_types))
        if len(filter.metrics) > 0:
            q_list.append(Q(metric__in=filter.metrics))
        if filter.counted_from is not None:
            q_list.append(Q(counted_on__gte=filter.counted_from))
        if filter.counted_to is not None:
            q_list.append(Q(counted_on__lte=filter.counted_to))

        return AnalyticsDaily.objects.filter(*q_list)

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = self.queryset(filter).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsDailyData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsDaily.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        rows = self.queryset(filter).values("metric", "counted_on").annotate(total=Sum("count")).order_by("counted_on", "metric")
        return Result.ok([AnalyticsDayTotalData(metric=AnalyticsMetric(row["metric"]), count=row["total"], counted_on=row["counted_on"]) for row in rows])

    @Result.shield_exception()
    def sum_by_object(self, filter: FilterOption, page: PageOption) -> Result[list[AnalyticsObjectTotalData], FatalError]:
        qs = self.queryset(filter).values(object_type=F("analytics__object_type"), object_id=F("analytics__object_id")).annotate(total=Sum("count")).order_by("-total", "object_id")
        rows = qs[page.offset:page.offset + page.limit] if page.limit != 0 else qs[page.offset:]
        return Result.ok([AnalyticsObjectTotalData(object_type=AnalyticsObjectType(row["object_type"]), object_id=row["object_id"], count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_by_position(self, filter: FilterOption) -> Result[list[AnalyticsPositionTotalData], FatalError]:
        rows = self.queryset(filter).values("position").annotate(total=Sum("count")).order_by("position")
        return Result.ok([AnalyticsPositionTotalData(position=row["position"], count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_by_source(self, filter: FilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        rows = self.queryset(filter).exclude(source="").values("source").annotate(total=Sum("count")).order_by("-total", "source")
        return Result.ok([AnalyticsSourceTotalData(source=AnalyticsSource(row["source"]), count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_by_source_day(self, filter: FilterOption) -> Result[list[AnalyticsSourceDayTotalData], FatalError]:
        rows = self.queryset(filter).exclude(source="").values("source", "counted_on").annotate(total=Sum("count")).order_by("counted_on", "source")
        return Result.ok([AnalyticsSourceDayTotalData(source=AnalyticsSource(row["source"]), count=row["total"], counted_on=row["counted_on"]) for row in rows])

    @Result.shield_exception()
    def save(self, obj: AnalyticsDailyData) -> Result[None, FatalError]:
        model, _ = AnalyticsDaily.objects.get_or_create(
            analytics_id=obj.analytics_id,
            metric=obj.metric.value,
            source=obj.source.value if obj.source is not None else "",
            position=obj.position,
            counted_on=obj.counted_on,
        )
        AnalyticsDaily.objects.filter(id=model.id).update(count=F("count") + obj.count)
        return Result.ok(None)

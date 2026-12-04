from django.db.models import F, Q, Sum
from django.db.models.query import QuerySet
from myus.db.models.analytics import Analytics, AnalyticsDaily
from myus.domain.analytics.data import AnalyticsData, AnalyticsDailyData, AnalyticsDayTotalData, AnalyticsObjectTotalData, AnalyticsSourceTotalData
from myus.domain.analytics.interface import AnalyticsInterface, DailyFilterOption, DailySortOption, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from ._convert import convert_daily_data, convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


ANALYTICS_FIELDS = ["owner_id", "channel_id", "category_id", "object_type", "object_id", "published_at", "deleted_at"]


class AnalyticsRepository(AnalyticsInterface):
    def queryset(self, filter: FilterOption) -> QuerySet[Analytics]:
        q_list: list[Q] = []
        if filter.owner_id != 0:
            q_list.append(Q(owner_id=filter.owner_id))
        if filter.channel_id != 0:
            q_list.append(Q(channel_id=filter.channel_id))
        if filter.object_type is not None:
            q_list.append(Q(object_type=filter.object_type.value))
        if len(filter.object_ids) > 0:
            q_list.append(Q(object_id__in=filter.object_ids))

        return Analytics.objects.filter(*q_list)

    def daily_queryset(self, filter: DailyFilterOption) -> QuerySet[AnalyticsDaily]:
        q_list: list[Q] = []
        if filter.owner_id != 0:
            q_list.append(Q(analytics__owner_id=filter.owner_id))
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
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(Analytics.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AnalyticsData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ANALYTICS_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def get_daily_ids(self, filter: DailyFilterOption, sort: DailySortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = self.daily_queryset(filter).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get_daily(self, ids: list[int]) -> Result[list[AnalyticsDailyData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsDaily.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_daily_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def sum_daily_by_day(self, filter: DailyFilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        rows = self.daily_queryset(filter).values("metric", "counted_on").annotate(total=Sum("count")).order_by("counted_on", "metric")
        return Result.ok([AnalyticsDayTotalData(metric=AnalyticsMetric(row["metric"]), count=row["total"], counted_on=row["counted_on"]) for row in rows])

    @Result.shield_exception()
    def sum_daily_by_object(self, filter: DailyFilterOption, page: PageOption) -> Result[list[AnalyticsObjectTotalData], FatalError]:
        qs = self.daily_queryset(filter).values(object_type=F("analytics__object_type"), object_id=F("analytics__object_id")).annotate(total=Sum("count")).order_by("-total", "object_id")
        rows = qs[page.offset:page.offset + page.limit] if page.limit != 0 else qs[page.offset:]
        return Result.ok([AnalyticsObjectTotalData(object_type=AnalyticsObjectType(row["object_type"]), object_id=row["object_id"], count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_daily_by_source(self, filter: DailyFilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        rows = self.daily_queryset(filter).exclude(source="").values("source").annotate(total=Sum("count")).order_by("-total", "source")
        return Result.ok([AnalyticsSourceTotalData(source=AnalyticsSource(row["source"]), count=row["total"]) for row in rows])

    @Result.shield_exception()
    def save_daily(self, obj: AnalyticsDailyData) -> Result[None, FatalError]:
        model, _ = AnalyticsDaily.objects.get_or_create(
            analytics_id=obj.analytics_id,
            metric=obj.metric.value,
            source=obj.source.value if obj.source is not None else "",
            position=obj.position,
            counted_on=obj.counted_on,
        )
        AnalyticsDaily.objects.filter(id=model.id).update(count=F("count") + obj.count)
        return Result.ok(None)

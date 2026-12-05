from collections import Counter
from django.db.models import Count, F, Min, OuterRef, Q, Subquery, Sum
from django.db.models.query import QuerySet
from myus.db.models.analytics import Analytics, AnalyticsDaily, AnalyticsViewer
from myus.domain.analytics.data import AnalyticsData, AnalyticsDailyData, AnalyticsDayTotalData, AnalyticsObjectTotalData, AnalyticsPositionTotalData, AnalyticsSourceTotalData, AnalyticsSourceDayTotalData, AnalyticsViewerData, AnalyticsViewerDaysTotalData
from myus.domain.analytics.interface import AnalyticsInterface, DailyFilterOption, DailySortOption, FilterOption, PageOption, SortOption, ViewerFilterOption, ViewerSortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource
from ._convert import convert_daily_data, convert_data, convert_viewer_data, marshal_data, marshal_viewer_data
from ..common import get_save_new_ids, page_queryset, sort_ids


ANALYTICS_FIELDS = ["owner_id", "channel_id", "category_id", "object_type", "object_id", "published_at", "deleted_at"]
ANALYTICS_VIEWER_FIELDS = ["analytics_id", "user_id", "viewed_on"]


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
        if filter.is_deleted is not None:
            q_list.append(Q(deleted_at__isnull=not filter.is_deleted))
        if filter.published_from is not None:
            q_list.append(Q(published_at__gte=filter.published_from))
        if filter.published_to is not None:
            q_list.append(Q(published_at__lt=filter.published_to))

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

    def viewer_queryset(self, filter: ViewerFilterOption) -> QuerySet[AnalyticsViewer]:
        q_list: list[Q] = []
        if filter.analytics_id != 0:
            q_list.append(Q(analytics_id=filter.analytics_id))
        if filter.user_id != 0:
            q_list.append(Q(user_id=filter.user_id))
        if filter.owner_id != 0:
            q_list.append(Q(analytics__owner_id=filter.owner_id))
        if filter.object_type is not None:
            q_list.append(Q(analytics__object_type=filter.object_type.value))
        if filter.viewed_on is not None:
            q_list.append(Q(viewed_on=filter.viewed_on))
        if filter.viewed_from is not None:
            q_list.append(Q(viewed_on__gte=filter.viewed_from))
        if filter.viewed_to is not None:
            q_list.append(Q(viewed_on__lte=filter.viewed_to))

        return AnalyticsViewer.objects.filter(*q_list)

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
    def sum_daily_by_position(self, filter: DailyFilterOption) -> Result[list[AnalyticsPositionTotalData], FatalError]:
        rows = self.daily_queryset(filter).values("position").annotate(total=Sum("count")).order_by("position")
        return Result.ok([AnalyticsPositionTotalData(position=row["position"], count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_daily_by_source(self, filter: DailyFilterOption) -> Result[list[AnalyticsSourceTotalData], FatalError]:
        rows = self.daily_queryset(filter).exclude(source="").values("source").annotate(total=Sum("count")).order_by("-total", "source")
        return Result.ok([AnalyticsSourceTotalData(source=AnalyticsSource(row["source"]), count=row["total"]) for row in rows])

    @Result.shield_exception()
    def sum_daily_by_source_day(self, filter: DailyFilterOption) -> Result[list[AnalyticsSourceDayTotalData], FatalError]:
        rows = self.daily_queryset(filter).exclude(source="").values("source", "counted_on").annotate(total=Sum("count")).order_by("counted_on", "source")
        return Result.ok([AnalyticsSourceDayTotalData(source=AnalyticsSource(row["source"]), count=row["total"], counted_on=row["counted_on"]) for row in rows])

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

    @Result.shield_exception()
    def get_viewer_ids(self, filter: ViewerFilterOption, sort: ViewerSortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = self.viewer_queryset(filter).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get_viewer(self, ids: list[int]) -> Result[list[AnalyticsViewerData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsViewer.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_viewer_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save_viewer(self, objs: list[AnalyticsViewerData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_viewer_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ANALYTICS_VIEWER_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def sum_viewer_by_day(self, filter: ViewerFilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        first_viewed_on = AnalyticsViewer.objects.filter(analytics_id=OuterRef("analytics_id"), user_id=OuterRef("user_id")).order_by().values("user_id").annotate(first=Min("viewed_on")).values("first")
        rows = (
            self.viewer_queryset(filter)
            .annotate(first_viewed_on=Subquery(first_viewed_on))
            .values("viewed_on")
            .annotate(new_count=Count("id", filter=Q(first_viewed_on=F("viewed_on"))), returning_count=Count("id", filter=Q(first_viewed_on__lt=F("viewed_on"))))
            .order_by("viewed_on")
        )
        totals: list[AnalyticsDayTotalData] = []
        for row in rows:
            if row["new_count"] > 0:
                totals.append(AnalyticsDayTotalData(metric=AnalyticsMetric.NEW_VIEWER, count=row["new_count"], counted_on=row["viewed_on"]))
            if row["returning_count"] > 0:
                totals.append(AnalyticsDayTotalData(metric=AnalyticsMetric.RETURNING_VIEWER, count=row["returning_count"], counted_on=row["viewed_on"]))

        return Result.ok(totals)

    @Result.shield_exception()
    def count_viewer_by_days(self, filter: ViewerFilterOption) -> Result[list[AnalyticsViewerDaysTotalData], FatalError]:
        rows = self.viewer_queryset(filter).values("user_id").annotate(days=Count("viewed_on", distinct=True)).values_list("days", flat=True)
        counts = Counter(rows)
        return Result.ok([AnalyticsViewerDaysTotalData(days=days, count=count) for days, count in sorted(counts.items())])

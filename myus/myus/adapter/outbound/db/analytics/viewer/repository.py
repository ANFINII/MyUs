from collections import Counter
from django.db.models import Count, F, Min, OuterRef, Q, Subquery
from django.db.models.query import QuerySet
from myus.db.models.analytics import AnalyticsViewer
from myus.domain.analytics.data import AnalyticsDayTotalData
from myus.domain.analytics.viewer.data import AnalyticsViewerBornTotalData, AnalyticsViewerData, AnalyticsViewerDaysTotalData
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsMetric
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


ANALYTICS_VIEWER_FIELDS = ["analytics_id", "user_id", "viewed_on"]


class AnalyticsViewerRepository(AnalyticsViewerInterface):
    def queryset(self, filter: FilterOption) -> QuerySet[AnalyticsViewer]:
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
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsViewerData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsViewer.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AnalyticsViewerData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ANALYTICS_VIEWER_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def sum_by_day(self, filter: FilterOption) -> Result[list[AnalyticsDayTotalData], FatalError]:
        first_viewed_on = AnalyticsViewer.objects.filter(analytics_id=OuterRef("analytics_id"), user_id=OuterRef("user_id")).order_by().values("user_id").annotate(first=Min("viewed_on")).values("first")
        rows = (
            self.queryset(filter)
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
    def count_by_days(self, filter: FilterOption) -> Result[list[AnalyticsViewerDaysTotalData], FatalError]:
        rows = self.queryset(filter).values("user_id").annotate(days=Count("viewed_on", distinct=True)).values_list("days", flat=True)
        counts = Counter(rows)
        return Result.ok([AnalyticsViewerDaysTotalData(days=days, count=count) for days, count in sorted(counts.items())])

    @Result.shield_exception()
    def count_by_born_on(self, filter: FilterOption) -> Result[list[AnalyticsViewerBornTotalData], FatalError]:
        rows = self.queryset(filter).filter(user__profile__born_on__isnull=False).values("user__profile__born_on").annotate(count=Count("user_id", distinct=True)).order_by("user__profile__born_on")
        return Result.ok([AnalyticsViewerBornTotalData(born_on=row["user__profile__born_on"], count=row["count"]) for row in rows])

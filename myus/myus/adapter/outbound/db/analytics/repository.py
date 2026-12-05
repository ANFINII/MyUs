from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.analytics import Analytics
from myus.domain.analytics.data import AnalyticsData
from myus.domain.analytics.interface import AnalyticsInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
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
        if filter.is_deleted is not None:
            q_list.append(Q(deleted_at__isnull=not filter.is_deleted))
        if filter.published_from is not None:
            q_list.append(Q(published_at__gte=filter.published_from))
        if filter.published_to is not None:
            q_list.append(Q(published_at__lt=filter.published_to))

        return Analytics.objects.filter(*q_list)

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

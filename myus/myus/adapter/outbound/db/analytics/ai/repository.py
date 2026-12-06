from django.db.models import Q
from myus.db.models.analytics import AnalyticsAiHistory
from myus.domain.analytics.ai.data import AnalyticsAiHistoryData
from myus.domain.analytics.ai.interface import AnalyticsAiHistoryInterface, FilterOption, PageOption, SortOption
from myus.domain.analytics.ai.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


ANALYTICS_AI_HISTORY_FIELDS = ["user_id", "target", "media_ulid", "provider", "model", "text", "created_at"]


class AnalyticsAiHistoryRepository(AnalyticsAiHistoryInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid != "":
            q_list.append(Q(ulid=filter.ulid))
        if filter.user_id != 0:
            q_list.append(Q(user_id=filter.user_id))
        if filter.target is not None:
            q_list.append(Q(target=filter.target.value))
        if filter.media_ulid != "":
            q_list.append(Q(media_ulid=filter.media_ulid))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = AnalyticsAiHistory.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AnalyticsAiHistoryData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AnalyticsAiHistory.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AnalyticsAiHistoryData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ANALYTICS_AI_HISTORY_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)

        AnalyticsAiHistory.objects.filter(id__in=ids).delete()
        return Result.ok(None)

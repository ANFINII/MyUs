from django.db.models import Q
from myus.db.models.collection import WatchHistory
from myus.domain.watch_history.data import WatchHistoryData
from myus.domain.watch_history.interface import FilterOption, PageOption, SortOption, WatchHistoryInterface
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


WATCH_HISTORY_FIELDS = ["user_id", "media_type", "object_id", "seconds", "watched_at"]


class WatchHistoryRepository(WatchHistoryInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.user_id:
            q_list.append(Q(user_id=filter.user_id))
        if filter.media_type is not None:
            q_list.append(Q(media_type=filter.media_type))
        if filter.object_id:
            q_list.append(Q(object_id=filter.object_id))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = WatchHistory.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[WatchHistoryData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(WatchHistory.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[WatchHistoryData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, WATCH_HISTORY_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)

        WatchHistory.objects.filter(id__in=ids).delete()
        return Result.ok(None)

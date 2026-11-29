from django.db.models import Q
from myus.db.models.watch_later import WatchLater
from myus.domain.watch_later.data import WatchLaterData
from myus.domain.watch_later.interface import FilterOption, PageOption, SortOption, WatchLaterInterface
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


WATCH_LATER_FIELDS = ["user_id", "video_id"]


class WatchLaterRepository(WatchLaterInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.user_id:
            q_list.append(Q(user_id=filter.user_id))
        if filter.video_id:
            q_list.append(Q(video_id=filter.video_id))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = WatchLater.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[WatchLaterData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(WatchLater.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[WatchLaterData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, WATCH_LATER_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)

        WatchLater.objects.filter(id__in=ids).delete()
        return Result.ok(None)

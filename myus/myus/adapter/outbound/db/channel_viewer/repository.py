from django.db.models import Q
from myus.db.models.channel import ChannelViewer
from myus.domain.channel_viewer.data import ChannelViewerData
from myus.domain.channel_viewer.interface import ChannelViewerInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


CHANNEL_VIEWER_FIELDS = ["user_id", "channel_id", "last_viewed_on"]


class ChannelViewerRepository(ChannelViewerInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.user_id:
            q_list.append(Q(user_id=filter.user_id))
        if filter.channel_id:
            q_list.append(Q(channel_id=filter.channel_id))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = ChannelViewer.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[ChannelViewerData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(ChannelViewer.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[ChannelViewerData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, CHANNEL_VIEWER_FIELDS)

        return Result.ok(new_ids)

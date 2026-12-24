from django.db.models import Q
from myus.db.models.advertise import AdvertiseShareChannel
from myus.domain.advertise.share_channel.data import AdvertiseShareChannelData
from myus.domain.advertise.share_channel.interface import AdvertiseShareChannelInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data
from ...common import page_queryset, sort_ids


class AdvertiseShareChannelRepository(AdvertiseShareChannelInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.is_approved is not None:
            q_list.append(Q(approved_at__isnull=not filter.is_approved))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = AdvertiseShareChannel.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseShareChannelData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AdvertiseShareChannel.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

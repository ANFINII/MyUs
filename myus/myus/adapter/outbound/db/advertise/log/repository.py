from django.db.models import Q
from myus.db.models.log import AdvertiseLog
from myus.domain.advertise.log.data import AdvertiseLogData
from myus.domain.advertise.log.interface import AdvertiseLogInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


ADVERTISE_LOG_FIELDS = ["advertise_id", "analytics_id", "user_id", "type", "source", "ip_address", "amount", "created_at"]


class AdvertiseLogRepository(AdvertiseLogInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.advertise_id != 0:
            q_list.append(Q(advertise_id=filter.advertise_id))
        if filter.analytics_id != 0:
            q_list.append(Q(analytics_id=filter.analytics_id))
        if filter.channel_id != 0:
            q_list.append(Q(analytics__channel_id=filter.channel_id))
        if filter.user_id != 0:
            q_list.append(Q(user_id=filter.user_id))
        if filter.type is not None:
            q_list.append(Q(type=filter.type.value))
        if filter.source is not None:
            q_list.append(Q(source=filter.source.value))
        if filter.ip_address != "":
            q_list.append(Q(ip_address=filter.ip_address))
        if filter.is_charged is not None:
            q_list.append(Q(amount__gt=0) if filter.is_charged else Q(amount=0))
        if filter.created_from is not None:
            q_list.append(Q(created_at__gte=filter.created_from))
        if filter.created_to is not None:
            q_list.append(Q(created_at__lt=filter.created_to))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = AdvertiseLog.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseLogData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(AdvertiseLog.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AdvertiseLogData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, ADVERTISE_LOG_FIELDS)

        return Result.ok(new_ids)

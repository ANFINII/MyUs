from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.channel import Channel
from myus.domain.channel.data import ChannelData
from myus.domain.channel.interface import ChannelInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


CHANNEL_FIELDS = ["owner_id", "avatar", "name", "description", "is_default", "archived_at", "updated_at"]


class ChannelRepository(ChannelInterface):
    def queryset(self) -> QuerySet[Channel]:
        return Channel.objects.select_related("owner")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if filter.owner_id:
            q_list.append(Q(owner_id=filter.owner_id))
        if filter.is_default is not None:
            q_list.append(Q(is_default=filter.is_default))
        if filter.is_archived is not None:
            q_list.append(Q(archived_at__isnull=not filter.is_archived))
        if filter.is_ad_shared is not None:
            q_list.append(Q(ad_share_started_at__isnull=not filter.is_ad_shared))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Channel.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[ChannelData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[ChannelData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, CHANNEL_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def save_subscriber_count(self, id: int, subscriber_count: int) -> Result[None, FatalError]:
        Channel.objects.filter(id=id).update(subscriber_count=subscriber_count)
        return Result.ok(None)

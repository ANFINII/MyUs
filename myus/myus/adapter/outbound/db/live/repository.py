from datetime import datetime
from django.db.models.query import QuerySet
from myus.db.models.live import Live
from myus.domain.live.data import LiveData
from myus.domain.live.interface import FilterOption, LiveInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, sort_ids


LIVE_FIELDS = ["stream_id", "viewer_count", "stop_reason", "starts_at", "started_at", "ended_at", "checked_at", "archived_at", "updated_at"]


class LiveRepository(LiveInterface):
    def queryset(self) -> QuerySet[Live]:
        return Live.objects.select_related("channel", "channel__owner")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = Live.objects.all()
        if len(filter.channel_arns) > 0:
            qs = qs.filter(channel_arn__in=filter.channel_arns)
        if filter.is_ended is not None:
            qs = qs.filter(ended_at__isnull=not filter.is_ended)
        if filter.is_archived is not None:
            qs = qs.filter(archived_at__isnull=not filter.is_archived)

        qs = qs.order_by("id" if sort.is_asc else "-id")
        if page.limit > 0:
            qs = qs[page.offset:page.offset + page.limit]
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[LiveData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        return Result.ok([convert_data(obj) for obj in sort_ids(objs, ids)])

    @Result.shield_exception()
    def bulk_save(self, objs: list[LiveData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        return Result.ok(get_save_new_ids([marshal_data(o) for o in objs], LIVE_FIELDS))

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        Live.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def save_checked_at(self, video_live_id: int, before: datetime | None, now: datetime) -> Result[bool, FatalError]:
        count = Live.objects.filter(id=video_live_id, checked_at=before).update(checked_at=now)
        return Result.ok(count == 1)

from datetime import date
from django.db.models import F
from django.utils import timezone
from myus.db.models.live import LiveUsage
from myus.domain.live.usage.data import LiveUsageData
from myus.domain.live.usage.interface import FilterOption, LiveUsageInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ...common import sort_ids


class LiveUsageRepository(LiveUsageInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = LiveUsage.objects.all()
        if filter.user_id:
            qs = qs.filter(user_id=filter.user_id)
        if filter.month_on is not None:
            qs = qs.filter(month_on=filter.month_on)

        qs = qs.order_by("id" if sort.is_asc else "-id")
        if page.limit > 0:
            qs = qs[page.offset:page.offset + page.limit]
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[LiveUsageData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(LiveUsage.objects.filter(id__in=ids))
        return Result.ok([LiveUsageData(
            id=obj.id,
            user_id=obj.user_id,
            month_on=obj.month_on,
            broadcast_seconds=obj.broadcast_seconds,
            viewer_seconds=obj.viewer_seconds,
        ) for obj in sort_ids(objs, ids)])

    @Result.shield_exception()
    def save_amount(self, user_id: int, month_on: date, broadcast_seconds: int, viewer_seconds: int) -> Result[None, FatalError]:
        obj, _ = LiveUsage.objects.get_or_create(user_id=user_id, month_on=month_on)
        LiveUsage.objects.filter(id=obj.id).update(
            broadcast_seconds=F("broadcast_seconds") + broadcast_seconds,
            viewer_seconds=F("viewer_seconds") + viewer_seconds,
            updated_at=timezone.now(),
        )
        return Result.ok(None)

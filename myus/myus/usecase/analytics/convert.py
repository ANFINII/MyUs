from django.utils.timezone import localdate
from myus.domain.analytics.data import AnalyticsCountData
from myus.domain.analytics.interface import AnalyticsCountInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource


@Result.shield_exception()
def save_analytics_count_data(owner_id: int, object_type: AnalyticsObjectType, object_id: int, metric: AnalyticsMetric, source: AnalyticsSource | None = None, position: int = 0, count: int = 1) -> Result[None, FatalError]:
    repo = injector.get(AnalyticsCountInterface)
    save_ret = repo.save_count(AnalyticsCountData(id=0, owner_id=owner_id, object_type=object_type, object_id=object_id, metric=metric, source=source, position=position, count=count, counted_on=localdate()))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_watch_data(owner_id: int, object_type: AnalyticsObjectType, object_id: int, seconds: int, positions: list[int]) -> Result[None, FatalError]:
    if seconds > 0:
        watch_ret = save_analytics_count_data(owner_id, object_type, object_id, AnalyticsMetric.WATCH, count=seconds)
        if watch_ret.is_err:
            return Result.err(watch_ret.err_value)

    for position in sorted(set(positions)):
        retention_ret = save_analytics_count_data(owner_id, object_type, object_id, AnalyticsMetric.RETENTION, position=position)
        if retention_ret.is_err:
            return Result.err(retention_ret.err_value)

    return Result.ok(None)

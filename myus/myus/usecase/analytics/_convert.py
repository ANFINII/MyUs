from django.utils.timezone import localdate
from myus.domain.analytics.data import AnalyticsCountData
from myus.domain.analytics.interface import AnalyticsCountInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource


@Result.shield_exception()
def save_analytics_count_data(owner_id: int, object_type: AnalyticsObjectType, object_id: int, metric: AnalyticsMetric, source: AnalyticsSource | None = None, count: int = 1) -> Result[None, FatalError]:
    repo = injector.get(AnalyticsCountInterface)
    save_ret = repo.save_count(AnalyticsCountData(id=0, owner_id=owner_id, object_id=object_id, object_type=object_type, metric=metric, source=source, count=count, counted_on=localdate()))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


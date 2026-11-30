from myus.utils.common.result import FatalError, Result
from myus.utils.enum.access_log import AccessType
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric
from ..access_log._convert import save_access_data
from ..analytics._convert import save_analytics_count_data


@Result.shield_exception()
def save_userpage_read_data(user_id: int, ip_address: str) -> Result[None, FatalError]:
    access_ret = save_access_data(ip_address, AccessType.USER, user_id)
    if access_ret.is_err:
        return Result.err(access_ret.err_value)

    is_accessed = access_ret.ok_value
    if not is_accessed:
        return Result.ok(None)

    count_ret = save_analytics_count_data(user_id, AnalyticsObjectType.USER, user_id, AnalyticsMetric.VIEW)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    return Result.ok(None)

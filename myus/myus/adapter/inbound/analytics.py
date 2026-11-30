from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.analytics.core import get_analytics
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from myus.utils.enum.analytics import AnalyticsPeriod
from myus.utils.enum.media import MediaType
from .auth import auth_check
from .schema.analytics import AnalyticsEarningOut, AnalyticsOut, AnalyticsSeriesOut, AnalyticsWorkOut
from .schema.common import ErrorOut, ErrorType


class ManageAnalyticsAPI:
    """ManageAnalyticsAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: AnalyticsOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, period: AnalyticsPeriod, media_type: MediaType | None = None):
        log.info("request", period=period.value, media_type=media_type)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_analytics(user_id, period, media_type)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        analytics = ret.ok_value
        earning = analytics.earning
        return 200, AnalyticsOut(
            counted_from=analytics.counted_from,
            counted_to=analytics.counted_to,
            series=[AnalyticsSeriesOut(metric=s.metric, previous_total=s.previous_total, counts=s.counts) for s in analytics.series],
            works=[AnalyticsWorkOut(ulid=w.ulid, media_type=w.media_type, title=w.title, image=w.image, period_view_count=w.period_view_count, view_count=w.view_count) for w in analytics.works],
            earning=AnalyticsEarningOut(currency=earning.currency, previous_total=earning.previous_total, counts=earning.counts) if earning is not None else None,
        )

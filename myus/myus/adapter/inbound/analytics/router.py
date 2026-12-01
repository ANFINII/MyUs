from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.analytics.core import get_analytics, get_media_analytics, increment_media_watch
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from myus.utils.enum.analytics import AnalyticsPeriod
from myus.utils.enum.media import MediaType
from .schema import AnalyticsWatchIn, AnalyticsSeriesOut, AnalyticsSourceOut, AnalyticsEarningOut, AnalyticsWorkOut, AnalyticsOut, AnalyticsMediaOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, ErrorType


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
        userpage = analytics.userpage
        earning = analytics.earning
        return 200, AnalyticsOut(
            counted_from=analytics.counted_from,
            counted_to=analytics.counted_to,
            userpage=AnalyticsSeriesOut(metric=userpage.metric, previous_total=userpage.previous_total, counts=userpage.counts),
            series=[AnalyticsSeriesOut(metric=s.metric, previous_total=s.previous_total, counts=s.counts) for s in analytics.series],
            sources=[AnalyticsSourceOut(source=s.source, count=s.count) for s in analytics.sources],
            works=[AnalyticsWorkOut(ulid=w.ulid, media_type=w.media_type, title=w.title, image=w.image, period_view_count=w.period_view_count, view_count=w.view_count) for w in analytics.works],
            earning=AnalyticsEarningOut(currency=earning.currency, previous_total=earning.previous_total, counts=earning.counts) if earning is not None else None,
        )

    @staticmethod
    @router.get("/{media_type}/{ulid}", response={200: AnalyticsMediaOut, 400: ErrorOut, 500: ErrorOut})
    def media(request: HttpRequest, media_type: MediaType, ulid: str, period: AnalyticsPeriod):
        log.info("request", media_type=media_type, ulid=ulid, period=period.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_media_analytics(user_id, media_type, ulid, period)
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
        return 200, AnalyticsMediaOut(
            ulid=analytics.ulid,
            media_type=analytics.media_type,
            title=analytics.title,
            image=analytics.image,
            view_count=analytics.view_count,
            like_count=analytics.like_count,
            published_at=analytics.published_at,
            counted_from=analytics.counted_from,
            counted_to=analytics.counted_to,
            series=[AnalyticsSeriesOut(metric=s.metric, previous_total=s.previous_total, counts=s.counts) for s in analytics.series],
            sources=[AnalyticsSourceOut(source=s.source, count=s.count) for s in analytics.sources],
            retention=analytics.retention,
        )


class AnalyticsWatchAPI:
    """AnalyticsWatchAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def post(request: HttpRequest, input: AnalyticsWatchIn):
        log.info("request", input=input)

        ret = increment_media_watch(input.media_type, input.ulid, input.seconds, input.positions)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, None

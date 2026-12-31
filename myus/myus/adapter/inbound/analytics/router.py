from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.usecase.ai.core import ask_analytics_ai, ask_compare_analytics_ai, ask_media_analytics_ai, create_analytics_ai_history, delete_analytics_ai_history, list_analytics_ai_history
from myus.usecase.analytics.dto import AnalyticsAiHistoryCreateDTO
from myus.usecase.analytics.core import get_analytics, get_analytics_compare, get_media_analytics, increment_media_impression, increment_media_watch
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.analytics import AnalyticsPeriod
from myus.utils.enum.error import ErrorType
from myus.utils.enum.media import MediaType
from myus.utils.enum.ai import AiProvider
from .schema import AnalyticsAiHistoryCreateIn, AnalyticsAiHistoryIn, AnalyticsAiHistoryOut, AnalyticsAiOut, AnalyticsImpressionIn, AnalyticsIn, AnalyticsWatchIn, AnalyticsSeriesOut, AnalyticsSourceOut, AnalyticsEarningOut, AnalyticsWorkOut, AnalyticsSaleOut, AnalyticsOut, AnalyticsPostOut, AnalyticsViewerLayerOut, AnalyticsCompareIn, AnalyticsCompareWorkOut, AnalyticsCompareOut, AnalyticsMediaOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut


class AnalyticsAPI:
    """AnalyticsAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: AnalyticsOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, input: Query[AnalyticsIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_analytics(user_id, input.period, input.media_type, input.counted_from, input.counted_to)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        obj = ret.ok_value
        userpage = obj.userpage
        earning = obj.earning
        return 200, AnalyticsOut(
            counted_from=obj.counted_from,
            counted_to=obj.counted_to,
            userpage=AnalyticsSeriesOut(metric=userpage.metric, previous_counts=userpage.previous_counts, counts=userpage.counts),
            series=[AnalyticsSeriesOut(metric=s.metric, previous_counts=s.previous_counts, counts=s.counts) for s in obj.series],
            viewer_layer=AnalyticsViewerLayerOut(once=obj.viewer_layer.once, occasional=obj.viewer_layer.occasional, frequent=obj.viewer_layer.frequent),
            previous_viewer_layer=AnalyticsViewerLayerOut(once=obj.previous_viewer_layer.once, occasional=obj.previous_viewer_layer.occasional, frequent=obj.previous_viewer_layer.frequent),
            viewer_age=obj.viewer_age,
            previous_viewer_age=obj.previous_viewer_age,
            view_hours=obj.view_hours,
            sources=[AnalyticsSourceOut(source=s.source, count=s.count, counts=s.counts) for s in obj.sources],
            works=[AnalyticsWorkOut(media_type=w.media_type, ulid=w.ulid, title=w.title, thumbnail=w.thumbnail, period_view_count=w.period_view_count, view_count=w.view_count) for w in obj.works],
            sales=[AnalyticsSaleOut(media_type=s.media_type, ulid=s.ulid, title=s.title, thumbnail=s.thumbnail, sale_count=s.sale_count, amount=s.amount) for s in obj.sales],
            posts=[AnalyticsPostOut(media_type=p.media_type, ulid=p.ulid, title=p.title, published_at=p.published_at) for p in obj.posts],
            earning=AnalyticsEarningOut(currency=earning.currency, previous_counts=earning.previous_counts, counts=earning.counts) if earning is not None else None,
        )

    @staticmethod
    @router.get("/compare", response={200: AnalyticsCompareOut, 400: ErrorOut, 500: ErrorOut})
    def get_compare(request: HttpRequest, input: Query[AnalyticsCompareIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_analytics_compare(user_id, input.metric)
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

        works = ret.ok_value
        return 200, AnalyticsCompareOut(works=[AnalyticsCompareWorkOut(media_type=w.media_type, ulid=w.ulid, title=w.title, thumbnail=w.thumbnail, published_at=w.published_at, counts=w.counts) for w in works])

    @staticmethod
    @router.get("/ai/history", response={200: list[AnalyticsAiHistoryOut], 400: ErrorOut, 500: ErrorOut})
    def list_ai_history(request: HttpRequest, input: Query[AnalyticsAiHistoryIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = list_analytics_ai_history(user_id, input.target, input.media_ulid)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = ret.ok_value
        return 200, [AnalyticsAiHistoryOut(ulid=o.ulid, target=o.target, media_ulid=o.media_ulid, provider=o.provider, model=o.model, text=o.text, created_at=o.created_at) for o in objs]

    @staticmethod
    @router.post("/ai/history", response={200: AnalyticsAiHistoryOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_history(request: HttpRequest, input: AnalyticsAiHistoryCreateIn):
        log.info("request", target=input.target, media_ulid=input.media_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = create_analytics_ai_history(user_id, AnalyticsAiHistoryCreateDTO(**input.model_dump()))
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        obj = ret.ok_value
        return 200, AnalyticsAiHistoryOut(ulid=obj.ulid, target=obj.target, media_ulid=obj.media_ulid, provider=obj.provider, model=obj.model, text=obj.text, created_at=obj.created_at)

    @staticmethod
    @router.delete("/ai/history/{ulid}", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def delete_ai_history(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_analytics_ai_history(user_id, ulid)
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

    @staticmethod
    @router.get("/{media_type}/{ulid}", response={200: AnalyticsMediaOut, 400: ErrorOut, 500: ErrorOut})
    def get_media(request: HttpRequest, media_type: MediaType, ulid: str, period: AnalyticsPeriod):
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

        obj = ret.ok_value
        return 200, AnalyticsMediaOut(
            media_type=obj.media_type,
            ulid=obj.ulid,
            title=obj.title,
            thumbnail=obj.thumbnail,
            view_count=obj.view_count,
            like_count=obj.like_count,
            published_at=obj.published_at,
            counted_from=obj.counted_from,
            counted_to=obj.counted_to,
            series=[AnalyticsSeriesOut(metric=s.metric, previous_counts=s.previous_counts, counts=s.counts) for s in obj.series],
            sources=[AnalyticsSourceOut(source=s.source, count=s.count, counts=s.counts) for s in obj.sources],
            retention=obj.retention,
            average_retention=obj.average_retention,
        )

    @staticmethod
    @router.post("/watch", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def create_watch(request: HttpRequest, input: AnalyticsWatchIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = increment_media_watch(user_id, input.media_type, input.ulid, input.seconds, input.positions)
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

    @staticmethod
    @router.post("/impression", response={200: None, 500: ErrorOut})
    def create_impression(request: HttpRequest, input: AnalyticsImpressionIn):
        log.info("request", input=input)

        media_ulids: dict[MediaType, list[str]] = {media_type: [] for media_type in MediaType}
        for item in input.items:
            media_ulids[item.media_type].append(item.ulid)

        ret = increment_media_impression(media_ulids, input.source)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, None

    @staticmethod
    @router.post("/ai", response={200: AnalyticsAiOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai(request: HttpRequest, input: AnalyticsIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = ask_analytics_ai(user_id, input.period, input.media_type, input.counted_from, input.counted_to, input.provider)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        ai = ret.ok_value
        return 200, AnalyticsAiOut(provider=ai.provider, model=ai.model, text=ai.text)

    @staticmethod
    @router.post("/{media_type}/{ulid}/ai", response={200: AnalyticsAiOut, 400: ErrorOut, 500: ErrorOut})
    def create_media_ai(request: HttpRequest, media_type: MediaType, ulid: str, period: AnalyticsPeriod, provider: AiProvider | None = None):
        log.info("request", media_type=media_type, ulid=ulid, period=period.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = ask_media_analytics_ai(user_id, media_type, ulid, period, provider)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        ai = ret.ok_value
        return 200, AnalyticsAiOut(provider=ai.provider, model=ai.model, text=ai.text)

    @staticmethod
    @router.post("/compare/ai", response={200: AnalyticsAiOut, 400: ErrorOut, 500: ErrorOut})
    def create_compare_ai(request: HttpRequest, input: AnalyticsCompareIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = ask_compare_analytics_ai(user_id, input.metric, input.provider)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        ai = ret.ok_value
        return 200, AnalyticsAiOut(provider=ai.provider, model=ai.model, text=ai.text)

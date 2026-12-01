from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.collection.watch_later.core import get_watch_later_videos, upsert_watch_later
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError
from myus.utils.enum.error import ErrorType
from .schema import WatchLaterIn, WatchLaterOut
from ...main.video.convert import convert_videos
from ...main.video.schema import VideoOut
from ....auth.router import auth_check
from ....common.schema import ErrorOut


class WatchLaterAPI:
    """WatchLaterAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: WatchLaterOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: WatchLaterIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = upsert_watch_later(user_id, input.video_ulid, input.is_watch_later)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        is_watch_later = ret.ok_value
        return 200, WatchLaterOut(is_watch_later=is_watch_later)

    @staticmethod
    @router.get("", response={200: list[VideoOut], 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        videos_ret = get_watch_later_videos(user_id)
        if videos_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        videos = videos_ret.ok_value
        return 200, convert_videos(videos)

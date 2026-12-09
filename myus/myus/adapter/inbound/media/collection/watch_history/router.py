from ninja import Query, Router
from django.http import HttpRequest
from myus.usecase.media.collection.watch_history.core import get_watch_history, delete_watch_history
from myus.utils.common.logger import log
from myus.utils.enum.error import ErrorType
from .schema import WatchHistoryDeleteIn, WatchHistoryIn, WatchHistoryListOut, WatchHistoryOut
from ....auth.router import auth_check
from ....common.schema import ErrorOut, SuccessOut


class WatchHistoryAPI:
    """WatchHistoryAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: WatchHistoryListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, input: Query[WatchHistoryIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_watch_history(user_id, input.media_type, input.limit, input.offset)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = ret.ok_value
        items = [
            WatchHistoryOut(id=x.id, media_type=x.media_type, ulid=x.ulid, title=x.title, thumbnail=x.thumbnail, channel_name=x.channel_name, watched_at=x.watched_at)
            for x in objs
        ]

        return 200, WatchHistoryListOut(total=total, items=items)

    @staticmethod
    @router.delete("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, input: WatchHistoryDeleteIn):
        log.info("request", ids=input.ids)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_watch_history(user_id, input.ids)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, SuccessOut(message="OK")

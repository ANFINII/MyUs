from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.collection.watch_history.core import get_watch_history, delete_watch_history
from myus.utils.common.logger import log
from myus.utils.enum.error import ErrorType
from ...main.audio.convert import convert_audios
from ...main.blog.convert import convert_blogs
from ...main.chat.convert import convert_chats
from ...main.comic.convert import convert_comics
from ...main.picture.convert import convert_pictures
from ...main.video.convert import convert_videos
from ...schema import HomeOut
from ....auth.router import auth_check
from ....common.schema import ErrorOut, SuccessOut


class WatchHistoryAPI:
    """WatchHistoryAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: HomeOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_watch_history(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        obj = ret.ok_value
        data = HomeOut(
            videos=convert_videos(obj.videos),
            audios=convert_audios(obj.audios),
            blogs=convert_blogs(obj.blogs),
            comics=convert_comics(obj.comics),
            pictures=convert_pictures(obj.pictures),
            chats=convert_chats(obj.chats),
        )

        return 200, data

    @staticmethod
    @router.delete("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_watch_history(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, SuccessOut(message="OK")

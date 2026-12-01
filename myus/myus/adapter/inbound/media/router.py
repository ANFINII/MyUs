from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.core import get_home, increment_media_view
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError
from myus.utils.enum.error import ErrorType
from myus.utils.enum.media import MediaSort
from myus.utils.functions.common import get_client_ip
from .main.audio.convert import convert_audios
from .main.blog.convert import convert_blogs
from .main.chat.convert import convert_chats
from .main.comic.convert import convert_comics
from .main.picture.convert import convert_pictures
from .main.video.convert import convert_videos
from .schema import MediaViewIn, MediaViewOut, HomeOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut


class HomeAPI:
    """HomeAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: HomeOut, 500: ErrorOut})
    def get(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.RECOMMEND):
        log.info("request", search=search, sort=sort)

        ret = get_home(8, search, sort)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        home = ret.ok_value
        data = HomeOut(
            videos=convert_videos(home.videos),
            audios=convert_audios(home.audios),
            blogs=convert_blogs(home.blogs),
            comics=convert_comics(home.comics),
            pictures=convert_pictures(home.pictures),
            chats=convert_chats(home.chats),
        )

        return 200, data


class MediaViewAPI:
    """MediaViewAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaViewOut, 400: ErrorOut, 500: ErrorOut})
    def post_view(request: HttpRequest, input: MediaViewIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = increment_media_view(user_id, input.media_type, input.ulid, input.source, get_client_ip(request))
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        view_count = ret.ok_value
        return 200, MediaViewOut(view_count=view_count)

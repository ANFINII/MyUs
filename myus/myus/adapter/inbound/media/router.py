from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.usecase.media.core import get_home, get_media_link, get_ranking, increment_media_view
from myus.usecase.media.main.audio.core import get_member_audio_ulids
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError
from myus.utils.enum.error import ErrorType
from myus.utils.enum.media import MediaType
from myus.utils.functions.common import get_client_ip
from .convert import convert_media_filter, convert_rankings
from .main.audio.convert import convert_audios
from .main.blog.convert import convert_blogs
from .main.chat.convert import convert_chats
from .main.comic.convert import convert_comics
from .main.picture.convert import convert_pictures
from .main.video.convert import convert_videos
from .schema import MediaLinkOut, MediaViewIn, MediaViewOut, HomeOut, RankingIn, RankingOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SearchIn


class HomeAPI:
    """HomeAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: HomeOut, 500: ErrorOut})
    def get(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        ret = get_home(8, input.search, input.sort, convert_media_filter(input, user_id_ret.ok_value))
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        home = ret.ok_value
        member_ret = get_member_audio_ulids(user_id_ret.ok_value, home.audios)
        if member_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        data = HomeOut(
            videos=convert_videos(home.videos),
            audios=convert_audios(home.audios, unlocked=frozenset(member_ret.ok_value)),
            blogs=convert_blogs(home.blogs),
            comics=convert_comics(home.comics),
            pictures=convert_pictures(home.pictures),
            chats=convert_chats(home.chats),
        )

        return 200, data


class RankingAPI:
    """RankingAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: list[RankingOut], 500: ErrorOut})
    def list(request: HttpRequest, input: Query[RankingIn]):
        log.info("request", input=input)

        ret = get_ranking(input.period, input.media_type)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        rankings = ret.ok_value
        data = convert_rankings(rankings)
        return 200, data


class MediaLinkAPI:
    """MediaLinkAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: MediaLinkOut, 400: ErrorOut, 500: ErrorOut})
    def get_link(request: HttpRequest, media_type: Query[MediaType], ulid: Query[str]):
        log.info("request", media_type=media_type, ulid=ulid)

        ret = get_media_link(media_type, ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        link = ret.ok_value
        return 200, MediaLinkOut(media_type=link.media_type, ulid=link.ulid, title=link.title, thumbnail=link.thumbnail, channel_name=link.channel_name)


class MediaViewAPI:
    """MediaViewAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaViewOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: MediaViewIn):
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

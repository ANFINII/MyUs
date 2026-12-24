from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.usecase.media.main.audio.core import get_member_audio_ulids
from myus.usecase.channel.core import get_channel_data, get_user_channels
from myus.usecase.subscribe.core import get_subscribe_channels
from myus.usecase.user.core import get_visible_user_data
from myus.usecase.userpage.core import get_userpage_advertises, get_userpage_media, increment_userpage_view, is_followed
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import create_url, get_client_ip
from .schema import UserpageMediaOut, UserpageOut
from ..advertise.convert import convert_advertises
from ..advertise.schema import AdvertiseListOut
from ..auth.router import auth_check
from ..channel.schema import ChannelOut, ChannelOwnerOut
from ..common.schema import ErrorOut, SearchIn
from ..media.main.audio.convert import convert_audios
from ..media.main.blog.convert import convert_blogs
from ..media.main.chat.convert import convert_chats
from ..media.main.comic.convert import convert_comics
from ..media.main.picture.convert import convert_pictures
from ..media.main.video.convert import convert_videos


class UserpageAPI:
    """UserpageAPI"""

    router = Router()

    @staticmethod
    @router.get("/{ulid}", response={200: UserpageOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_ret = get_visible_user_data(ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        channels_ret = get_user_channels(user.user.id, is_archived=False)
        if channels_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        channels = channels_ret.ok_value
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        is_follow = False
        subscribe_channel_ulids: list[str] = []
        if user_id is not None:
            follow_ret = is_followed(user_id, user.user.id)
            if follow_ret.is_err:
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

            is_follow = follow_ret.ok_value
            subscribe_ret = get_subscribe_channels(user_id)
            if subscribe_ret.is_err:
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

            subscribe_channels = subscribe_ret.ok_value
            subscribe_channel_ulids = [c.ulid for c in subscribe_channels if c.owner.id == user.user.id]

        data = UserpageOut(
            avatar=create_url(user.user.avatar),
            banner=create_url(user.mypage.banner),
            email=user.mypage.email,
            nickname=user.user.nickname,
            bio=user.mypage.bio,
            follower_count=user.mypage.follower_count,
            followee_count=user.mypage.followee_count,
            is_follow=is_follow,
            joined_at=user.user.joined_at,
            subscribe_channel_ulids=subscribe_channel_ulids,
            channels=[
                ChannelOut(
                    ulid=str(c.ulid),
                    avatar=create_url(c.avatar),
                    name=c.name,
                    description=c.description,
                    subscriber_count=c.subscriber_count,
                    is_default=c.is_default,
                    archived_at=c.archived_at,
                    created_at=c.created_at,
                    owner=ChannelOwnerOut(ulid=c.owner.ulid, nickname=c.owner.nickname, avatar=create_url(c.owner.avatar)),
                )
                for c in channels
            ],
        )

        return 200, data

    @staticmethod
    @router.get("/{ulid}/media", response={200: UserpageMediaOut, 400: ErrorOut, 500: ErrorOut})
    def list_media(request: HttpRequest, ulid: str, input: Query[SearchIn]):
        log.info("request", ulid=ulid, input=input)

        user_ret = get_visible_user_data(ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        channel_id = 0
        if input.channel:
            channel_ret = get_channel_data(input.channel)
            if channel_ret.is_err:
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

            obj = channel_ret.ok_value
            if obj is None:
                return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.channelNotFound")
            channel_id = obj.id

        media_ret = get_userpage_media(8, input.search, owner_id=user.user.id, channel_id=channel_id)
        if media_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        media = media_ret.ok_value
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        member_ret = get_member_audio_ulids(user_id_ret.ok_value, media.audios)
        if member_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        data = UserpageMediaOut(
            videos=convert_videos(media.videos),
            audios=convert_audios(media.audios, unlocked=frozenset(member_ret.ok_value)),
            blogs=convert_blogs(media.blogs),
            comics=convert_comics(media.comics),
            pictures=convert_pictures(media.pictures),
            chats=convert_chats(media.chats),
        )

        return 200, data

    @staticmethod
    @router.get("/{ulid}/advertise", response={200: AdvertiseListOut, 400: ErrorOut, 500: ErrorOut})
    def list_advertise(request: HttpRequest, ulid: str, input: Query[SearchIn]):
        log.info("request", ulid=ulid, input=input)

        user_ret = get_visible_user_data(ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        advertises_ret = get_userpage_advertises(input.search, owner_id=user.user.id)
        if advertises_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        advertises, author_map = advertises_ret.ok_value
        return 200, AdvertiseListOut(total=len(advertises), is_advertise=True, items=convert_advertises(advertises, author_map))

    @staticmethod
    @router.post("/{ulid}/view", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def create_view(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        ret = increment_userpage_view(ulid, get_client_ip(request))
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

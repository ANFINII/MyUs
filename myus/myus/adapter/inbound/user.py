from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.domain.payment.plan import get_plan
from myus.usecase.channel.core import get_channel_data, get_user_channels
from myus.usecase.follow.core import get_followers, get_followees, upsert_follow
from myus.usecase.notification.core import get_notification, notification_confirm, notification_delete
from myus.usecase.search_tag.core import get_search_tag_data, update_search_tags
from myus.usecase.subscribe.core import get_subscribe_channels
from myus.usecase.user.core import get_user_data, like_comment, like_media
from myus.usecase.user.dto import SearchTagDTO
from myus.usecase.userpage.core import get_userpage_ads, get_userpage_media, increment_userpage_read, is_followed
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, ValidationError
from myus.utils.functions.common import create_url, get_client_ip
from .advertise import convert_ads
from .auth.auth import auth_check
from .common.schema import ErrorOut, ErrorType, SuccessOut
from .media.convert import convert_videos, convert_audios, convert_blogs, convert_comics, convert_pictures, convert_chats
from .schema.advertise import AdvertiseListOut
from .schema.channel import ChannelOut, ChannelOwnerOut
from .schema.follow import FollowIn, FollowOut, FollowUserOut
from .schema.notification import NotificationContentOut, NotificationIn, NotificationItemOut, NotificationOut, NotificationUserOut
from .schema.user import LikeCommentIn, LikeMediaIn, LikeOut, SearchTagIn, SearchTagOut, UserOut
from .schema.userpage import UserpageMediaOut, UserpageOut


class UserAPI:
    """ユーザーAPI"""

    router = Router()

    @staticmethod
    @router.get("/me", response={200: UserOut, 400: ErrorOut, 500: ErrorOut})
    def get_user_me(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        user_data_ret = get_user_data(user_id=user_id)
        if user_data_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_data = user_data_ret.ok_value
        if user_data is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        user = user_data.user
        custom = user_data.custom
        plan = get_plan(user_data.user_plan.plan)

        data = UserOut(
            avatar=create_url(str(user.avatar)),
            ulid=str(user.ulid),
            nickname=user.nickname,
            bar_color=custom.bar_color,
            player_color=custom.player_color,
            is_active=user.is_active,
            is_staff=user.is_staff,
            is_video_ad_off=plan is not None and plan.is_video_ad_off,
            is_ai_connected=plan is not None and plan.is_ai and custom.ai_provider is not None,
        )

        return 200, data

    @staticmethod
    @router.get("/search_tag", response={200: list[SearchTagOut], 400: ErrorOut, 500: ErrorOut})
    def get_search_tag(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        tags_ret = get_search_tag_data(user_id)
        if tags_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        tags = tags_ret.ok_value
        data = [SearchTagOut(name=x.name, sequence=x.sequence) for x in tags]
        return 200, data

    @staticmethod
    @router.put("/search_tag", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put_search_tag(request: HttpRequest, input: list[SearchTagIn]):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = [SearchTagDTO(**tag.model_dump()) for tag in input]
        update_ret = update_search_tags(user_id, dto)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/followers", response={200: list[FollowUserOut], 400: ErrorOut, 500: ErrorOut})
    def get_followers(request: HttpRequest, search: str = ""):
        log.info("request", search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        followers_ret = get_followers(user_id, search, 100)
        if followers_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        followers = followers_ret.ok_value
        data = [
            FollowUserOut(
                ulid=x.ulid,
                avatar=x.avatar,
                nickname=x.nickname,
                bio=x.bio,
                follower_count=x.follower_count,
                followee_count=x.followee_count,
            )
            for x in followers
        ]

        return 200, data

    @staticmethod
    @router.get("/followees", response={200: list[FollowUserOut], 400: ErrorOut, 500: ErrorOut})
    def get_followees(request: HttpRequest, search: str = ""):
        log.info("request", search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        followees_ret = get_followees(user_id, search, 100)
        if followees_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        followees = followees_ret.ok_value
        data = [
            FollowUserOut(
                ulid=x.ulid,
                avatar=x.avatar,
                nickname=x.nickname,
                bio=x.bio,
                follower_count=x.follower_count,
                followee_count=x.followee_count,
            )
            for x in followees
        ]

        return 200, data

    @staticmethod
    @router.post("/follow", response={200: FollowOut, 400: ErrorOut, 500: ErrorOut})
    def follow_user(request: HttpRequest, input: FollowIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        follower_ret = get_user_data(user_id=user_id)
        if follower_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        follower = follower_ret.ok_value
        if follower is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        follow_ret = upsert_follow(follower, input.ulid, input.is_follow)
        if follow_ret.is_err:
            message = follow_ret.err_value.message
            match follow_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(follow_ret.err_value)

        follow = follow_ret.ok_value
        data = FollowOut(is_follow=follow.is_follow, follower_count=follow.follower_count)
        return 200, data

    @staticmethod
    @router.post("/like/media", response={200: LikeOut, 400: ErrorOut, 500: ErrorOut})
    def post_like_media(request: HttpRequest, input: LikeMediaIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        like_ret = like_media(user_id, input.media_type, input.ulid)
        if like_ret.is_err:
            message = like_ret.err_value.message
            match like_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(like_ret.err_value)

        like = like_ret.ok_value
        data = LikeOut(is_like=like.is_like, like_count=like.like_count)
        return 200, data

    @staticmethod
    @router.post("/like/comment", response={200: LikeOut, 400: ErrorOut, 500: ErrorOut})
    def post_like_comment(request: HttpRequest, input: LikeCommentIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        like_ret = like_comment(user_id, input.ulid)
        if like_ret.is_err:
            message = like_ret.err_value.message
            match like_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(like_ret.err_value)

        like = like_ret.ok_value
        data = LikeOut(is_like=like.is_like, like_count=like.like_count)
        return 200, data

    @staticmethod
    @router.get("/notification", response={200: NotificationOut, 400: ErrorOut, 500: ErrorOut})
    def get_notifications(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        notification_ret = get_notification(user_id)
        if notification_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        notification = notification_ret.ok_value
        data = NotificationOut(
            count=notification.count,
            items=[
                NotificationItemOut(
                    ulid=item.ulid,
                    sender=NotificationUserOut(
                        avatar=item.sender.avatar,
                        ulid=item.sender.ulid,
                        nickname=item.sender.nickname,
                    ),
                    receiver=NotificationUserOut(
                        avatar=item.receiver.avatar if item.receiver else "",
                        ulid=item.receiver.ulid if item.receiver else "",
                        nickname=item.receiver.nickname if item.receiver else "",
                    ),
                    type_no=item.type_no,
                    type_name=item.type_name,
                    object_type=item.object_type,
                    content_object=NotificationContentOut(
                        id=item.content_object.id,
                        ulid=item.content_object.ulid,
                        title=item.content_object.title,
                        text=item.content_object.text,
                        view_count=item.content_object.view_count,
                        media_type=item.content_object.media_type,
                        media_ulid=item.content_object.media_ulid,
                        thread_ulid=item.content_object.thread_ulid,
                    ),
                    is_confirmed=item.is_confirmed,
                )
                for item in notification.items
            ],
        )

        return 200, data

    @staticmethod
    @router.post("/notification/confirmed", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def post_notification_confirmed(request: HttpRequest, input: NotificationIn):
        log.info("request", ulid=input.ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        confirm_ret = notification_confirm(user_id, input.ulid)
        if confirm_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/notification/deleted", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def post_notification_deleted(request: HttpRequest, input: NotificationIn):
        log.info("request", ulid=input.ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = notification_delete(user_id, input.ulid)
        if delete_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, SuccessOut(message="OK")


class UserpageAPI:
    """ユーザーページAPI"""

    router = Router()

    @staticmethod
    @router.get("/userpage/{ulid}", response={200: UserpageOut, 400: ErrorOut, 500: ErrorOut})
    def get_userpage(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_ret = get_user_data(ulid=ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        channels_ret = get_user_channels(user.user.id)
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
            nickname=user.user.nickname,
            email=user.mypage.email,
            bio=user.mypage.bio,
            joined_at=user.user.joined_at,
            follower_count=user.mypage.follower_count,
            followee_count=user.mypage.followee_count,
            is_follow=is_follow,
            subscribe_channel_ulids=subscribe_channel_ulids,
            channels=[
                ChannelOut(
                    ulid=str(c.ulid),
                    avatar=create_url(c.avatar),
                    name=c.name,
                    description=c.description,
                    is_default=c.is_default,
                    subscriber_count=c.subscriber_count,
                    owner=ChannelOwnerOut(ulid=c.owner.ulid, nickname=c.owner.nickname, avatar=create_url(c.owner.avatar)),
                )
                for c in channels
            ],
        )

        return 200, data

    @staticmethod
    @router.post("/userpage/{ulid}/read", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def read_userpage(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        ret = increment_userpage_read(ulid, get_client_ip(request))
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
    @router.get("/userpage/{ulid}/media", response={200: UserpageMediaOut, 400: ErrorOut, 500: ErrorOut})
    def get_userpage_media(request: HttpRequest, ulid: str, channel_ulid: str = "", search: str = ""):
        log.info("request", ulid=ulid, channel_ulid=channel_ulid, search=search)

        user_ret = get_user_data(ulid=ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        channel_id = 0
        if channel_ulid:
            channel_ret = get_channel_data(channel_ulid)
            if channel_ret.is_err:
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

            channel = channel_ret.ok_value
            if channel is None:
                return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.channelNotFound")
            channel_id = channel.id

        media_ret = get_userpage_media(8, search, owner_id=user.user.id, channel_id=channel_id)
        if media_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        media = media_ret.ok_value
        data = UserpageMediaOut(
            videos=convert_videos(media.videos),
            audios=convert_audios(media.audios),
            blogs=convert_blogs(media.blogs),
            comics=convert_comics(media.comics),
            pictures=convert_pictures(media.pictures),
            chats=convert_chats(media.chats),
        )

        return 200, data

    @staticmethod
    @router.get("/userpage/{ulid}/advertise", response={200: AdvertiseListOut, 400: ErrorOut, 500: ErrorOut})
    def get_userpage_ads(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_ret = get_user_data(ulid=ulid)
        if user_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user = user_ret.ok_value
        if user is None:
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message="error.userNotFound")

        ads_ret = get_userpage_ads(search, owner_id=user.user.id)
        if ads_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        advertises = ads_ret.ok_value
        return 200, AdvertiseListOut(total=len(advertises), is_advertise=True, items=convert_ads(advertises, {}))

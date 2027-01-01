from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.domain.payment.plan import get_plan
from myus.usecase.follow.core import get_followers, get_followees, upsert_follow
from myus.usecase.notification.core import get_notification, notification_confirm, notification_delete
from myus.usecase.search_tag.core import get_search_tag_data, update_search_tags
from myus.usecase.search_tag.dto import SearchTagDTO
from myus.usecase.user.core import get_user_data
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import create_url
from .schema import FollowIn, FollowListOut, FollowOut, FollowSearchIn, FollowUserOut, NotificationContentOut, NotificationIn, NotificationItemOut, NotificationOut, NotificationUserOut, SearchTagIn, SearchTagOut, UserOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SuccessOut
from ..payment.schema import MoneyOut


class UserAPI:
    """UserAPI"""

    router = Router()

    @staticmethod
    @router.get("/me", response={200: UserOut, 400: ErrorOut, 500: ErrorOut})
    def get_me(request: HttpRequest):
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

        obj = user_data.user
        custom = user_data.custom
        plan = get_plan(user_data.user_plan.plan)

        data = UserOut(
            ulid=str(obj.ulid),
            avatar=create_url(str(obj.avatar)),
            nickname=obj.nickname,
            bar_color=custom.bar_color,
            audio_bar_color=custom.audio_bar_color,
            player_color=custom.player_color,
            ai_provider=custom.ai_provider,
            sound_mode=user_data.notification.sound_mode,
            is_search_tag_shown=custom.is_search_tag_shown,
            is_active=obj.is_active,
            is_staff=obj.is_staff,
            is_ai_connected=plan is not None and plan.is_ai and len(custom.ais) > 0,
            ai_providers=[ai.provider for ai in custom.ais],
        )

        return 200, data

    @staticmethod
    @router.get("/search_tag", response={200: list[SearchTagOut], 400: ErrorOut, 500: ErrorOut})
    def list_search_tag(request: HttpRequest):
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
    def update_search_tag(request: HttpRequest, input: list[SearchTagIn]):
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
    @router.post("/follow", response={200: FollowOut, 400: ErrorOut, 500: ErrorOut})
    def save_follow(request: HttpRequest, input: FollowIn):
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
        data = FollowOut(follower_count=follow.follower_count, is_follow=follow.is_follow)
        return 200, data

    @staticmethod
    @router.get("/followers", response={200: FollowListOut, 400: ErrorOut, 500: ErrorOut})
    def list_follower(request: HttpRequest, input: Query[FollowSearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        followers_ret = get_followers(user_id, input.search, input.sort, input.is_mutual, input.limit, input.offset)
        if followers_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        followers, total = followers_ret.ok_value
        items = [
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
        data = FollowListOut(total=total, items=items)
        return 200, data

    @staticmethod
    @router.get("/followees", response={200: FollowListOut, 400: ErrorOut, 500: ErrorOut})
    def list_followee(request: HttpRequest, input: Query[FollowSearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        followees_ret = get_followees(user_id, input.search, input.sort, input.is_mutual, input.limit, input.offset)
        if followees_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        followees, total = followees_ret.ok_value
        items = [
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
        data = FollowListOut(total=total, items=items)
        return 200, data

    @staticmethod
    @router.get("/notification", response={200: NotificationOut, 400: ErrorOut, 500: ErrorOut})
    def list_notification(request: HttpRequest):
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
                    object_type=item.object_type,
                    type_no=item.type_no,
                    type_name=item.type_name,
                    is_confirmed=item.is_confirmed,
                    sender=NotificationUserOut(
                        ulid=item.sender.ulid,
                        avatar=item.sender.avatar,
                        nickname=item.sender.nickname,
                    ),
                    receiver=NotificationUserOut(
                        ulid=item.receiver.ulid if item.receiver else "",
                        avatar=item.receiver.avatar if item.receiver else "",
                        nickname=item.receiver.nickname if item.receiver else "",
                    ),
                    content_object=NotificationContentOut(
                        id=item.content_object.id,
                        ulid=item.content_object.ulid,
                        media_type=item.content_object.media_type,
                        media_ulid=item.content_object.media_ulid,
                        thread_ulid=item.content_object.thread_ulid,
                        title=item.content_object.title,
                        child_title=item.content_object.child_title,
                        text=item.content_object.text,
                        view_count=item.content_object.view_count,
                        price=MoneyOut(amount=item.content_object.price.amount, currency=item.content_object.price.currency) if item.content_object.price is not None else None,
                    ),
                )
                for item in notification.items
            ],
        )

        return 200, data

    @staticmethod
    @router.put("/notification", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update_notification(request: HttpRequest, input: NotificationIn):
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
    @router.delete("/notification", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete_notification(request: HttpRequest, input: NotificationIn):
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

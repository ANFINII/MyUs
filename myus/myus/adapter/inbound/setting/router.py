from typing import assert_never
from ninja import File, Form, Query, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.setting.core import update_profile, update_mypage, update_custom, save_custom_ai, delete_custom_ai, update_notification
from myus.usecase.setting.dto import UserProfileDTO, UserMypageDTO, UserCustomDTO, UserNotificationDTO
from myus.usecase.user.core import get_user_data
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import create_url
from myus.utils.functions.validation import has_birthday, has_email, has_number, has_phone, has_postal_code, has_username
from .schema import UserProfileIn, UserProfileOut, UserMypageIn, UserMypageOut, UserCustomIn, UserCustomAiDeleteIn, UserCustomAiIn, UserCustomAiOut, UserCustomOut, UserNotificationIn, UserNotificationOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SuccessOut


class SettingProfileAPI:
    """SettingProfileAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: UserProfileOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest):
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
        profile = user_data.profile

        data = UserProfileOut(
            avatar=create_url(str(user.avatar)),
            email=user.email,
            username=user.username,
            nickname=user.nickname,
            last_name=profile.last_name,
            first_name=profile.first_name,
            year=profile.born_on.year,
            month=profile.born_on.month,
            day=profile.born_on.day,
            gender=profile.gender,
            phone=profile.phone,
            country=profile.country,
            postal_code=profile.postal_code,
            prefecture=profile.prefecture,
            city=profile.city,
            street=profile.street,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, input: UserProfileIn = Form(...), avatar_file: UploadedFile = File(None)):
        log.info("request")

        message = profile_check(input)
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = UserProfileDTO(**input.model_dump())
        update_ret = update_profile(user_id, dto, avatar_file)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")


class SettingMypageAPI:
    """SettingMypageAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: UserMypageOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest):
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

        mypage = user_data.mypage
        user_plan = user_data.user_plan

        data = UserMypageOut(
            ulid=user_data.user.ulid,
            banner=create_url(str(mypage.banner)),
            email=mypage.email,
            bio=mypage.bio,
            follower_count=mypage.follower_count,
            followee_count=mypage.followee_count,
            plan=user_plan.plan,
            plan_started_at=user_plan.started_at,
            plan_ends_at=user_plan.ends_at,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, input: UserMypageIn = Form(...), banner_file: UploadedFile = File(None)):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = UserMypageDTO(**input.model_dump())
        update_ret = update_mypage(user_id, dto, banner_file)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")


class SettingCustomAPI:
    """SettingCustomAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: UserCustomOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest):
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

        custom = user_data.custom

        data = UserCustomOut(
            plan=user_data.user_plan.plan,
            bar_color=custom.bar_color,
            audio_bar_color=custom.audio_bar_color,
            player_color=custom.player_color,
            ai_provider=custom.ai_provider,
            is_ad_shown=custom.is_ad_shown,
            is_search_tag_shown=custom.is_search_tag_shown,
            is_history_saved=custom.is_history_saved,
            ais=[UserCustomAiOut(provider=a.provider, key_suffix=a.key_suffix) for a in custom.ais],
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, input: UserCustomIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = UserCustomDTO(**input.model_dump())
        update_ret = update_custom(user_id, dto)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.put("/ai", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update_ai(request: HttpRequest, input: UserCustomAiIn):
        log.info("request", provider=input.provider)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        save_ret = save_custom_ai(user_id, input.provider, input.api_key)
        if save_ret.is_err:
            message = save_ret.err_value.message
            match save_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(save_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("/ai", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete_ai(request: HttpRequest, input: Query[UserCustomAiDeleteIn]):
        log.info("request", provider=input.provider)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_custom_ai(user_id, input.provider)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")


class SettingNotificationAPI:
    """SettingNotificationAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: UserNotificationOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest):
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

        notification = user_data.notification

        data = UserNotificationOut(
            chat_sound=notification.chat_sound,
            is_video=notification.is_video,
            is_audio=notification.is_audio,
            is_blog=notification.is_blog,
            is_comic=notification.is_comic,
            is_picture=notification.is_picture,
            is_chat=notification.is_chat,
            is_follow=notification.is_follow,
            is_reply=notification.is_reply,
            is_mention=notification.is_mention,
            is_like=notification.is_like,
            is_views=notification.is_views,
            is_relation=notification.is_relation,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, input: UserNotificationIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = UserNotificationDTO(**input.model_dump())
        update_ret = update_notification(user_id, dto)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")


def profile_check(data: UserProfileIn) -> str:
    if has_email(data.email):
        return "error.emailInvalid"

    if has_username(data.username):
        return "error.usernameInvalid"

    if has_number(data.last_name):
        return "error.lastNameInvalid"

    if has_number(data.first_name):
        return "error.firstNameInvalid"

    if len(data.phone) > 0 and has_phone(data.phone):
        return "error.phoneInvalid"

    if len(data.postal_code) > 0 and has_postal_code(data.postal_code):
        return "error.postalCodeInvalid"

    if has_birthday(data.year, data.month, data.day):
        return "error.birthdayInvalid"

    return ""

from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.dto.user import SettingCustomDTO, SettingMypageDTO, SettingNotificationDTO, SettingProfileDTO
from myus.usecase.user.core import delete_custom_ai, get_user_data, save_custom_ai, update_custom, update_mypage, update_notification, update_profile
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.functions.common import create_url
from myus.utils.functions.validation import has_birthday, has_email, has_number, has_phone, has_postal_code, has_username
from .auth import auth_check
from .schema.common import ErrorOut, ErrorType, SuccessOut
from .schema.setting import SettingCustomAiIn, SettingCustomIn, SettingCustomOut, SettingMypageIn, SettingMypageOut, SettingNotificationIn, SettingNotificationOut, SettingProfileIn, SettingProfileOut


class SettingProfileAPI:
    """プロフィール設定API"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SettingProfileOut, 400: ErrorOut, 500: ErrorOut})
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

        data = SettingProfileOut(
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
    def put(request: HttpRequest, input: SettingProfileIn = Form(...), avatar_file: UploadedFile = File(None)):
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

        dto = SettingProfileDTO(**input.model_dump())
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
    """マイページ設定API"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SettingMypageOut, 400: ErrorOut, 500: ErrorOut})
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

        data = SettingMypageOut(
            ulid=user_data.user.ulid,
            banner=create_url(str(mypage.banner)),
            email=mypage.email,
            bio=mypage.bio,
            measurement_id=mypage.measurement_id,
            follower_count=mypage.follower_count,
            following_count=mypage.following_count,
            plan=user_plan.plan,
            plan_started_at=user_plan.started_at,
            plan_ends_at=user_plan.ends_at,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, input: SettingMypageIn = Form(...), banner_file: UploadedFile = File(None)):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = SettingMypageDTO(**input.model_dump())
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
    """カスタム設定API"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SettingCustomOut, 400: ErrorOut, 500: ErrorOut})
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

        data = SettingCustomOut(
            plan=user_data.user_plan.plan,
            bar_color=custom.bar_color,
            player_color=custom.player_color,
            is_ad_shown=custom.is_ad_shown,
            ai_provider=custom.ai_provider,
            ai_key_suffix=custom.ai_key_suffix,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, input: SettingCustomIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = SettingCustomDTO(**input.model_dump())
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
    def put_ai(request: HttpRequest, input: SettingCustomAiIn):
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
    def delete_ai(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_custom_ai(user_id)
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
    """通知設定API"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SettingNotificationOut, 400: ErrorOut, 500: ErrorOut})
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

        data = SettingNotificationOut(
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
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, input: SettingNotificationIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = SettingNotificationDTO(**input.model_dump())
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


def profile_check(data: SettingProfileIn) -> str:
    if has_email(data.email):
        return "error.emailInvalid"

    if has_username(data.username):
        return "error.usernameInvalid"

    if has_number(data.last_name):
        return "error.lastNameInvalid"

    if has_number(data.first_name):
        return "error.firstNameInvalid"

    if has_phone(data.phone):
        return "error.phoneInvalid"

    if has_postal_code(data.postal_code):
        return "error.postalCodeInvalid"

    if has_birthday(data.year, data.month, data.day):
        return "error.birthdayInvalid"

    return ""

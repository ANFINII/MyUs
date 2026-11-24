from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.dto.user import SettingCustomDTO, SettingMyPageDTO, SettingNotificationDTO, SettingProfileDTO
from myus.usecase.user.core import get_user_data, update_custom, update_mypage, update_notification, update_profile
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, ValidationError
from myus.utils.functions.common import create_url
from myus.utils.functions.validation import has_birthday, has_email, has_number, has_phone, has_postal_code, has_username
from .auth import auth_check
from .schema.common import ErrorOut, ErrorType, SuccessOut
from .schema.setting import SettingCustomIn, SettingCustomOut, SettingMyPageIn, SettingMyPageOut, SettingNotificationIn, SettingNotificationOut, SettingProfileIn, SettingProfileOut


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
            year=profile.birthday.year,
            month=profile.birthday.month,
            day=profile.birthday.day,
            gender=profile.gender,
            phone=profile.phone,
            country=profile.country,
            postal_code=profile.postal_code,
            prefecture=profile.prefecture,
            city=profile.city,
            street=profile.street,
            introduction=profile.introduction,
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


class SettingMyPageAPI:
    """マイページ設定API"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SettingMyPageOut, 400: ErrorOut, 500: ErrorOut})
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

        data = SettingMyPageOut(
            banner=create_url(str(mypage.banner)),
            ulid=user_data.user.ulid,
            nickname=user_data.user.nickname,
            email=mypage.email,
            content=mypage.content,
            follower_count=mypage.follower_count,
            following_count=mypage.following_count,
            measurement_id=mypage.measurement_id,
            plan=user_plan.plan,
            plan_start_date=user_plan.start_date,
            plan_end_date=user_plan.end_date,
        )

        return 200, data

    @staticmethod
    @router.put("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, input: SettingMyPageIn = Form(...), banner_file: UploadedFile = File(None)):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = SettingMyPageDTO(**input.model_dump())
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
            is_advertise=custom.is_advertise,
            bar_color=custom.bar_color,
            player_color=custom.player_color,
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

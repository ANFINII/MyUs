from typing import assert_never
from ninja import Router
from ninja.throttling import AnonRateThrottle
from django.conf import settings
from django.http import HttpRequest, HttpResponse
from myus.usecase.auth.core import change_email, change_password, create_auth_tokens, email_change_send_email, login_user, logout_user, password_reset_send_email, password_reset_verify_token, reset_password, signup_check, signup_send_email, signup_user, signup_verify_token, verify_token, withdraw_user
from myus.usecase.auth.dto import SignupDTO, PasswordChangeDTO, PasswordResetDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import get_client_ip
from .schema import EmailChangeIn, EmailChangeSendIn, LoginIn, PasswordChangeIn, PasswordResetEmailIn, PasswordResetIn, PasswordResetVerifyOut, SignupEmailIn, SignupIn, SignupVerifyOut, WithdrawalIn
from ..common.schema import ErrorOut, SuccessOut


class ClientIpThrottle(AnonRateThrottle):
    def get_ident(self, request: HttpRequest) -> str:
        return get_client_ip(request)


class LoginThrottle(ClientIpThrottle):
    scope = "login"


class MailThrottle(ClientIpThrottle):
    scope = "mail"


def auth_check(request: HttpRequest) -> Result[int | None, FatalError]:
    token = request.COOKIES.get("access_token")
    if token is None:
        return Result.ok(None)

    ret = verify_token(token, "access")
    if ret.is_err:
        return Result.err(ret.err_value)

    user_id = ret.ok_value
    return Result.ok(user_id)


class AuthAPI:
    """AuthAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest):
        log.info("request")

        ret = auth_check(request)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/refresh", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def refresh(request: HttpRequest, response: HttpResponse):
        log.info("request")

        token = request.COOKIES.get("refresh_token")
        if token is None:
            log.warning("refresh token missing in cookies")
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Refresh token not found")

        user_id_ret = verify_token(token, "refresh")
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        tokens_ret = create_auth_tokens(user_id)
        if tokens_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        tokens = tokens_ret.ok_value
        if tokens is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        access, _ = tokens
        response.delete_cookie("access_token")
        response.set_cookie("access_token", access, max_age=60 * 60 * 24, httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite=settings.SESSION_COOKIE_SAMESITE)

        return 200, None

    @staticmethod
    @router.post("/signup/email", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut}, throttle=MailThrottle("5/10m"))
    def signup_email(request: HttpRequest, input: SignupEmailIn):
        log.info("request")

        ret = signup_send_email(input.email, input.locale)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/signup/verify", response={200: SignupVerifyOut, 400: ErrorOut, 500: ErrorOut})
    def signup_verify(request: HttpRequest, token: str):
        log.info("request")

        ret = signup_verify_token(token)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        email = ret.ok_value
        if email is None:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.linkExpired")

        return 200, SignupVerifyOut(email=email)

    @staticmethod
    @router.post("/signup", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def signup(request: HttpRequest, input: SignupIn):
        log.info("request", username=input.username)

        token_ret = signup_verify_token(input.token)
        if token_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        token_email = token_ret.ok_value
        if token_email is None:
            log.warning("invalid token")
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.linkExpired")

        if token_email != input.email:
            log.warning("email mismatch")
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.emailMismatch")

        dto = SignupDTO(**input.model_dump())
        check_ret = signup_check(dto)
        if check_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = check_ret.ok_value
        if len(message) > 0:
            log.warning("validation failed", message=message)
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        ret = signup_user(dto)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.signupFailed")

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/login", response={200: None, 400: ErrorOut, 500: ErrorOut}, throttle=LoginThrottle("10/m"))
    def login(request: HttpRequest, response: HttpResponse, input: LoginIn):
        log.info("request", username=input.username)

        user_id_ret = login_user(input.username, input.password)
        if user_id_ret.is_err:
            message = user_id_ret.err_value.message
            match user_id_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(user_id_ret.err_value)

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.loginFailed")

        tokens_ret = create_auth_tokens(user_id)
        if tokens_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.tokenCreateFailed")

        tokens = tokens_ret.ok_value
        if tokens is None:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.loginFailed")

        access, refresh = tokens

        response.delete_cookie("access_token")
        response.delete_cookie("refresh_token")
        response.set_cookie("access_token", access, max_age=60 * 60 * 24, httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite=settings.SESSION_COOKIE_SAMESITE)
        response.set_cookie("refresh_token", refresh, max_age=60 * 60 * 24 * 30, httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite=settings.SESSION_COOKIE_SAMESITE)

        return 200, None

    @staticmethod
    @router.post("/logout", response={200: None, 500: ErrorOut})
    def logout(request: HttpRequest, response: HttpResponse):
        log.info("request")

        access = request.COOKIES.get("access_token", "")
        refresh = request.COOKIES.get("refresh_token", "")
        ret = logout_user(access, refresh)

        response.delete_cookie("access_token")
        response.delete_cookie("refresh_token")
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        return 200, None

    @staticmethod
    @router.post("/email/change/send", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut}, throttle=MailThrottle("5/10m"))
    def send_email_change(request: HttpRequest, input: EmailChangeSendIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = email_change_send_email(user_id, input.email, input.password, input.locale)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/email/change", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update_email(request: HttpRequest, response: HttpResponse, input: EmailChangeIn):
        log.info("request")

        ret = change_email(input.token)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        access = request.COOKIES.get("access_token", "")
        refresh = request.COOKIES.get("refresh_token", "")
        logout_ret = logout_user(access, refresh)
        if logout_ret.is_err:
            log.error("logout failed")

        response.delete_cookie("access_token")
        response.delete_cookie("refresh_token")
        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/password/change", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update_password(request: HttpRequest, response: HttpResponse, input: PasswordChangeIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = PasswordChangeDTO(**input.model_dump())
        change_ret = change_password(user_id, dto)
        if change_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = change_ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        tokens_ret = create_auth_tokens(user_id)
        if tokens_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        tokens = tokens_ret.ok_value
        if tokens is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        access, refresh = tokens
        response.set_cookie("access_token", access, max_age=60 * 60 * 24, httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite=settings.SESSION_COOKIE_SAMESITE)
        response.set_cookie("refresh_token", refresh, max_age=60 * 60 * 24 * 30, httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite=settings.SESSION_COOKIE_SAMESITE)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/password/reset/email", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut}, throttle=MailThrottle("5/10m"))
    def reset_password_email(request: HttpRequest, input: PasswordResetEmailIn):
        log.info("request")

        ret = password_reset_send_email(input.email, input.locale)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/password/reset/verify", response={200: PasswordResetVerifyOut, 400: ErrorOut, 500: ErrorOut})
    def reset_password_verify(request: HttpRequest, token: str):
        log.info("request")

        ret = password_reset_verify_token(token)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        verified = ret.ok_value
        if verified is None:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message="error.linkExpired")

        _, email = verified
        return 200, PasswordResetVerifyOut(email=email)

    @staticmethod
    @router.post("/password/reset", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def reset_password(request: HttpRequest, input: PasswordResetIn):
        log.info("request")

        dto = PasswordResetDTO(**input.model_dump())
        ret = reset_password(dto)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/withdrawal", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def withdrawal(request: HttpRequest, response: HttpResponse, input: WithdrawalIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        withdraw_ret = withdraw_user(user_id, input.password)
        if withdraw_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        message = withdraw_ret.ok_value
        if len(message) > 0:
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)

        response.delete_cookie("access_token")
        response.delete_cookie("refresh_token")
        return 200, SuccessOut(message="OK")

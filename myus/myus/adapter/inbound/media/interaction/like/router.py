from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.like.core import like_comment, like_media
from myus.usecase.quip.core import like_quip
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from myus.utils.enum.error import ErrorType
from .schema import LikeCommentIn, LikeMediaIn, LikeOut, LikeQuipIn
from ....auth.router import auth_check
from ....common.schema import ErrorOut


class LikeAPI:
    """LikeAPI"""

    router = Router()

    @staticmethod
    @router.post("/media", response={200: LikeOut, 400: ErrorOut, 500: ErrorOut})
    def save_media(request: HttpRequest, input: LikeMediaIn):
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
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(like_ret.err_value)

        like = like_ret.ok_value
        data = LikeOut(like_count=like.like_count, is_like=like.is_like)
        return 200, data

    @staticmethod
    @router.post("/comment", response={200: LikeOut, 400: ErrorOut, 500: ErrorOut})
    def save_comment(request: HttpRequest, input: LikeCommentIn):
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
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(like_ret.err_value)

        like = like_ret.ok_value
        data = LikeOut(like_count=like.like_count, is_like=like.is_like)
        return 200, data

    @staticmethod
    @router.post("/quip", response={200: LikeOut, 400: ErrorOut, 500: ErrorOut})
    def save_quip(request: HttpRequest, input: LikeQuipIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        like_ret = like_quip(user_id, input.ulid)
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
        data = LikeOut(like_count=like.like_count, is_like=like.is_like)
        return 200, data

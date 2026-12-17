from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.interaction.comment.core import create_comment, delete_comment, update_comment
from myus.usecase.media.interaction.comment.dto import CommentCreateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from myus.utils.enum.error import ErrorType
from .schema import CommentCreateIn, CommentOut, CommentUpdateIn
from ....auth.router import auth_check
from ....common.schema import ErrorOut, SuccessOut
from ....user.schema import AuthorOut


class CommentAPI:
    """CommentAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: CommentOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: CommentCreateIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = CommentCreateDTO(**input.model_dump())
        obj_ret = create_comment(user_id, dto)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = CommentOut(
            ulid=obj.ulid,
            text=obj.text,
            like_count=obj.like_count,
            is_comment_like=obj.is_comment_like,
            created_at=obj.created_at,
            updated_at=obj.updated_at,
            author=AuthorOut(
                ulid=obj.author.ulid,
                avatar=obj.author.avatar,
                nickname=obj.author.nickname,
                follower_count=obj.author.follower_count,
            ),
            replys=[],
        )

        return 200, data

    @staticmethod
    @router.put("/{comment_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, comment_ulid: str, input: CommentUpdateIn):
        log.info("request", comment_ulid=comment_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        update_ret = update_comment(user_id, comment_ulid, input.text)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("/{comment_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, comment_ulid: str):
        log.info("request", comment_ulid=comment_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_comment(user_id, comment_ulid)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")

from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.metadata.hashtag.core import get_master_hashtags, update_media_hashtags
from myus.usecase.media.metadata.hashtag.dto import HashtagDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from myus.utils.enum.error import ErrorType
from .schema import HashtagOut, HashtagsOut, MediaHashtagsIn
from ....auth.router import auth_check
from ....common.schema import ErrorOut


class HashtagAPI:
    """HashtagAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: HashtagsOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        hashtags_ret = get_master_hashtags()
        if hashtags_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        hashtags = hashtags_ret.ok_value
        return 200, [HashtagOut(ulid=h.ulid, name=h.name) for h in hashtags]

    @staticmethod
    @router.put("", response={200: HashtagsOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, input: MediaHashtagsIn):
        log.info("request", media_type=input.media_type.value, media_ulid=input.media_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        hashtags = [HashtagDTO(ulid=h.ulid, name=h.name) for h in input.hashtags]
        update_ret = update_media_hashtags(user_id, input.media_type, input.media_ulid, hashtags)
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

        saved = update_ret.ok_value
        return 200, [HashtagOut(ulid=h.ulid, name=h.name) for h in saved]

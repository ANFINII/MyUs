from typing import assert_never
from ninja import File, Form, Query, Router
from django.http import HttpRequest
from myus.usecase.quip.core import bookmark_quip, create_quip, create_quip_note, delete_quip, delete_quip_note, get_quip, list_bookmark, list_quip, list_timeline, list_trend, list_trend_hashtag, pin_quip, repost_quip, update_quip, update_quip_note
from myus.usecase.quip.dto import QuipCreateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from .convert import convert_quip, convert_quips
from .schema import QuipBookmarkOut, QuipCreateIn, QuipHashtagTrendOut, QuipListIn, QuipNoteIn, QuipOut, QuipPinOut, QuipRepostOut, QuipTimelineIn, QuipUpdateIn
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SuccessOut, UploadedFiles


class QuipAPI:
    """QuipAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: QuipOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: QuipCreateIn = Form(...), images: UploadedFiles = File([])):
        log.info("request", input=input, images=images)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = QuipCreateDTO(**input.model_dump())
        obj_ret = create_quip(user_id, dto, images)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        return 200, convert_quip(obj)

    @staticmethod
    @router.get("/timeline", response={200: list[QuipOut], 400: ErrorOut, 500: ErrorOut})
    def list_timeline(request: HttpRequest, input: Query[QuipTimelineIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = list_timeline(user_id, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        return 200, convert_quips(objs)

    @staticmethod
    @router.get("/trend", response={200: list[QuipOut], 500: ErrorOut})
    def list_trend(request: HttpRequest, input: Query[QuipTimelineIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        objs_ret = list_trend(user_id, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        return 200, convert_quips(objs)

    @staticmethod
    @router.get("/hashtag/trend", response={200: list[QuipHashtagTrendOut], 500: ErrorOut})
    def list_hashtag_trend(request: HttpRequest):
        log.info("request")

        objs_ret = list_trend_hashtag()
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        return 200, [QuipHashtagTrendOut(name=o.name, count=o.count) for o in objs]

    @staticmethod
    @router.get("/bookmark", response={200: list[QuipOut], 400: ErrorOut, 500: ErrorOut})
    def list_bookmark(request: HttpRequest, input: Query[QuipTimelineIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = list_bookmark(user_id, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        return 200, convert_quips(objs)

    @staticmethod
    @router.get("", response={200: list[QuipOut], 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, input: Query[QuipListIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        objs_ret = list_quip(user_id, input.author, input.channel, input.parent, input.hashtag, input.search, input.limit, input.offset)
        if objs_ret.is_err:
            message = objs_ret.err_value.message
            match objs_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(objs_ret.err_value)

        objs = objs_ret.ok_value
        return 200, convert_quips(objs)

    @staticmethod
    @router.get("/{quip_ulid}", response={200: QuipOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, quip_ulid: str):
        log.info("request", quip_ulid=quip_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        obj_ret = get_quip(user_id, quip_ulid)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        return 200, convert_quip(obj)

    @staticmethod
    @router.put("/{quip_ulid}", response={200: QuipOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, quip_ulid: str, input: QuipUpdateIn):
        log.info("request", quip_ulid=quip_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = update_quip(user_id, quip_ulid, input.text)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        return 200, convert_quip(obj)

    @staticmethod
    @router.delete("/{quip_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, quip_ulid: str):
        log.info("request", quip_ulid=quip_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_quip(user_id, quip_ulid)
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

    @staticmethod
    @router.post("/{quip_ulid}/note", response={200: QuipOut, 400: ErrorOut, 500: ErrorOut})
    def create_note(request: HttpRequest, quip_ulid: str, input: QuipNoteIn):
        log.info("request", quip_ulid=quip_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = create_quip_note(user_id, quip_ulid, input.text)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        return 200, convert_quip(obj)

    @staticmethod
    @router.put("/{quip_ulid}/note/{note_ulid}", response={200: QuipOut, 400: ErrorOut, 500: ErrorOut})
    def update_note(request: HttpRequest, quip_ulid: str, note_ulid: str, input: QuipNoteIn):
        log.info("request", quip_ulid=quip_ulid, note_ulid=note_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = update_quip_note(user_id, quip_ulid, note_ulid, input.text)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        return 200, convert_quip(obj)

    @staticmethod
    @router.delete("/{quip_ulid}/note/{note_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete_note(request: HttpRequest, quip_ulid: str, note_ulid: str):
        log.info("request", quip_ulid=quip_ulid, note_ulid=note_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_quip_note(user_id, quip_ulid, note_ulid)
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

    @staticmethod
    @router.post("/{quip_ulid}/repost", response={200: QuipRepostOut, 400: ErrorOut, 500: ErrorOut})
    def save_repost(request: HttpRequest, quip_ulid: str):
        log.info("request", quip_ulid=quip_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        repost_ret = repost_quip(user_id, quip_ulid)
        if repost_ret.is_err:
            message = repost_ret.err_value.message
            match repost_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(repost_ret.err_value)

        repost = repost_ret.ok_value
        return 200, QuipRepostOut(repost_count=repost.repost_count, is_repost=repost.is_repost)

    @staticmethod
    @router.post("/{quip_ulid}/bookmark", response={200: QuipBookmarkOut, 400: ErrorOut, 500: ErrorOut})
    def save_bookmark(request: HttpRequest, quip_ulid: str):
        log.info("request", quip_ulid=quip_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        bookmark_ret = bookmark_quip(user_id, quip_ulid)
        if bookmark_ret.is_err:
            message = bookmark_ret.err_value.message
            match bookmark_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(bookmark_ret.err_value)

        bookmark = bookmark_ret.ok_value
        return 200, QuipBookmarkOut(is_bookmark=bookmark.is_bookmark)

    @staticmethod
    @router.post("/{quip_ulid}/pin", response={200: QuipPinOut, 400: ErrorOut, 500: ErrorOut})
    def save_pin(request: HttpRequest, quip_ulid: str):
        log.info("request", quip_ulid=quip_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        pin_ret = pin_quip(user_id, quip_ulid)
        if pin_ret.is_err:
            message = pin_ret.err_value.message
            match pin_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(pin_ret.err_value)

        pin = pin_ret.ok_value
        return 200, QuipPinOut(is_pinned=pin.is_pinned)

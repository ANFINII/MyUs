from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.live.core import create_live, create_live_key, get_live_me, get_live_playback
from myus.usecase.live.dto import LiveCreateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.live import is_live_configured, is_live_enabled
from .schema import LiveCreateIn, LiveOwnerOut, LivePlaybackOut, LiveConfigOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SuccessOut
from ..media.main.schema import MediaCreateOut


class LiveAPI:
    """LiveAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: LiveCreateIn = Form(...), thumbnail: UploadedFile = File(...)):
        log.info("request", input=input, thumbnail=thumbnail)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = LiveCreateDTO(**input.model_dump())
        obj_ret = create_live(user_id, dto, thumbnail)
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
        return 200, MediaCreateOut(ulid=obj.ulid)

    @staticmethod
    @router.get("/{ulid}/me", response={200: LiveOwnerOut, 400: ErrorOut, 500: ErrorOut})
    def get_me(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = get_live_me(user_id, ulid)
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
        return 200, LiveOwnerOut(
            status=obj.status,
            stop_reason=obj.stop_reason,
            ingest_url=obj.ingest_url,
            stream_key=obj.stream_key,
            broadcast_seconds=obj.broadcast_seconds,
            broadcast_seconds_max=obj.broadcast_seconds_max,
            viewer_seconds=obj.viewer_seconds,
            viewer_seconds_max=obj.viewer_seconds_max,
            starts_at=obj.starts_at,
        )

    @staticmethod
    @router.get("/{ulid}", response={200: LivePlaybackOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        obj_ret = get_live_playback(user_id, ulid)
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
        return 200, LivePlaybackOut(status=obj.status, url=obj.url, viewer_count=obj.viewer_count, starts_at=obj.starts_at)

    @staticmethod
    @router.post("/{ulid}/key", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def create_key(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        key_ret = create_live_key(user_id, ulid)
        if key_ret.is_err:
            message = key_ret.err_value.message
            match key_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(key_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/config", response={200: LiveConfigOut})
    def get_config(request: HttpRequest):
        return 200, LiveConfigOut(is_enabled=is_live_enabled() and is_live_configured())

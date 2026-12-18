from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.channel.core import archive_user_channel, create_user_channel, get_user_channels, update_user_channel
from myus.usecase.channel.dto import ChannelDTO
from myus.usecase.subscribe.core import get_subscribe_channels, upsert_subscribe
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import create_url
from .schema import ChannelArchiveIn, ChannelCreateOut, ChannelIn, ChannelOut, ChannelsOut, ChannelOwnerOut, SubscribeIn, SubscribeOut
from ..auth.router import auth_check
from ..common.schema import ErrorOut, SuccessOut


class ChannelAPI:
    """ChannelAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: ChannelCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: ChannelIn = Form(...), avatar_file: UploadedFile = File(None)):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ChannelDTO(**input.model_dump())
        create_ret = create_user_channel(user_id, dto, avatar_file)
        if create_ret.is_err:
            message = create_ret.err_value.message
            match create_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(create_ret.err_value)

        ulid = create_ret.ok_value
        return 200, ChannelCreateOut(ulid=ulid)

    @staticmethod
    @router.get("", response={200: ChannelsOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_user_channels(user_id)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        data = [
            ChannelOut(
                ulid=str(c.ulid),
                avatar=create_url(c.avatar),
                name=c.name,
                description=c.description,
                subscriber_count=c.subscriber_count,
                is_default=c.is_default,
                archived_at=c.archived_at,
                created_at=c.created_at,
                owner=ChannelOwnerOut(ulid=c.owner.ulid, nickname=c.owner.nickname, avatar=create_url(c.owner.avatar)),
            )
            for c in objs
        ]

        return 200, data

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: ChannelIn = Form(...), avatar_file: UploadedFile = File(None)):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ChannelDTO(**input.model_dump())
        update_ret = update_user_channel(user_id, ulid, dto, avatar_file)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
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
    @router.put("/{ulid}/archive", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def archive(request: HttpRequest, ulid: str, input: ChannelArchiveIn):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        archive_ret = archive_user_channel(user_id, ulid, input.is_archived)
        if archive_ret.is_err:
            message = archive_ret.err_value.message
            match archive_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(archive_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/subscribe", response={200: SubscribeOut, 400: ErrorOut, 500: ErrorOut})
    def save_subscribe(request: HttpRequest, input: SubscribeIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        subscribe_ret = upsert_subscribe(user_id, input.channel_ulid, input.is_subscribe)
        if subscribe_ret.is_err:
            message = subscribe_ret.err_value.message
            match subscribe_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(subscribe_ret.err_value)

        subscribe = subscribe_ret.ok_value
        data = SubscribeOut(subscriber_count=subscribe.subscriber_count, is_subscribe=subscribe.is_subscribe)
        return 200, data

    @staticmethod
    @router.get("/subscribe", response={200: ChannelsOut, 400: ErrorOut, 500: ErrorOut})
    def list_subscribe(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_subscribe_channels(user_id)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = objs_ret.ok_value
        data = [
            ChannelOut(
                ulid=str(c.ulid),
                avatar=create_url(c.avatar),
                name=c.name,
                description=c.description,
                subscriber_count=c.subscriber_count,
                is_default=c.is_default,
                archived_at=c.archived_at,
                created_at=c.created_at,
                owner=ChannelOwnerOut(ulid=c.owner.ulid, nickname=c.owner.nickname, avatar=create_url(c.owner.avatar)),
            )
            for c in objs
        ]

        return 200, data

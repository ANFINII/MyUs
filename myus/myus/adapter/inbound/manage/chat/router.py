from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.usecase.manage.chat.core import get_manage_chats, get_manage_chat, update_manage_chat, delete_manage_chat
from myus.usecase.media.main.chat.dto import ChatUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from ...auth.router import auth_check
from ...common.schema import ErrorOut, ErrorType, Limit, Offset, SuccessOut
from ...media.main.chat.convert import convert_chats
from ...media.main.chat.schema import ChatUpdateIn, ChatOut, ChatListOut
from ...media.main.schema import BulkDeleteIn
from ...payment.convert import convert_product


class ManageChatAPI:
    """ManageChatAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: ChatListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", channel: str = "", limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, channel=channel, limit=limit, offset=offset)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        chats_ret = get_manage_chats(user_id, search, channel, limit, offset)
        if chats_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = chats_ret.ok_value
        return 200, ChatListOut(items=convert_chats(objs), total=total)

    @staticmethod
    @router.get("/{ulid}", response={200: ChatOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        chat_ret = get_manage_chat(user_id, ulid)
        if chat_ret.is_err:
            message = chat_ret.err_value.message
            match chat_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(chat_ret.err_value)

        chat, product = chat_ret.ok_value
        chat_out = convert_chats([chat])[0]
        return 200, chat_out.model_copy(update={"product": convert_product(product)})

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, ulid: str, input: ChatUpdateIn):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ChatUpdateDTO(**input.model_dump())
        update_ret = update_manage_chat(user_id, ulid, dto)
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
    @router.delete("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, input: BulkDeleteIn):
        log.info("request", ulids=input.ulids)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_manage_chat(user_id, input.ulids)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")

from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.usecase.media.main.chat.core import get_manage_chats, get_manage_chat, update_manage_chat, delete_manage_chat, create_chat, get_chats, get_chat_detail
from myus.usecase.media.main.chat.dto import ChatCreateDTO, ChatUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.media import MediaSort
from .convert import convert_chats
from .schema import ChatCreateIn, ChatListOut, ChatDetailOut, ChatSeriesOut, ChatDetailsOut, ChatUpdateIn, ChatOut
from ..schema import MediaCreateOut, BulkDeleteIn
from ...interaction.message.convert import convert_messages
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import ErrorOut, ErrorType, Limit, Offset, SuccessOut
from ....payment.convert import convert_product
from ....user.convert import convert_media_user


class ChatAPI:
    """ChatAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: ChatCreateIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ChatCreateDTO(**input.model_dump())
        obj_ret = create_chat(user_id=user_id, input=dto)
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
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: ChatListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        chats_ret = get_chats(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if chats_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = chats_ret.ok_value
        data = ChatListOut(items=convert_chats(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: ChatDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_chat_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_chats(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_chats("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = ChatDetailsOut(
            detail=ChatDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                thread_count=obj.thread_count,
                joined_count=obj.joined_count,
                is_purchased=obj.is_purchased,
                ends_on=obj.ends_on,
                sale_ends_on=obj.sale_ends_on,
                expires_at=obj.expires_at,
                messages=convert_messages(obj.messages),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_chats(objs),
            series=ChatSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_chats(series_objs)),
        )

        return 200, data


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

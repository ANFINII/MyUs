from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.usecase.ai.core import ask_chat_ai
from myus.usecase.broadcast.core import broadcast_create_message, broadcast_delete_message, broadcast_update_message, broadcast_toggle_reaction, broadcast_update_poll
from myus.usecase.media.interaction.message.core import close_message_poll, create_message, delete_message, get_message_links, get_replies, toggle_message_reaction, update_message, vote_message_poll
from myus.usecase.media.interaction.message.dto import MessagePollCreateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from .convert import convert_messages, convert_poll
from .schema import MessageAiIn, MessageAiOut, MessageOut, MessageLinkOut, MessageCreateIn, MessageUpdateIn, MessageReactionIn, MessageReactionOut, MessagePollOut, MessagePollVoteIn
from ....auth.router import auth_check
from ....common.schema import ErrorOut, SuccessOut
from ....user.convert import convert_author
from ....user.schema import AuthorOut


class MessageAPI:
    """MessageAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MessageOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: MessageCreateIn):
        log.info("request", chat_ulid=input.chat_ulid, parent_ulid=input.parent_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        poll = MessagePollCreateDTO(vote_limit=input.poll.vote_limit, ends_at=input.poll.ends_at, options=input.poll.options) if input.poll else None
        obj_ret = create_message(user_id, input.chat_ulid, input.text, input.parent_ulid, poll)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MessageOut(
            ulid=obj.ulid,
            text=obj.text,
            reply_count=0,
            created_at=obj.created_at,
            updated_at=obj.updated_at,
            author=AuthorOut(
                ulid=obj.author.ulid,
                avatar=obj.author.avatar,
                nickname=obj.author.nickname,
                follower_count=obj.author.follower_count,
            ),
            reply_authors=[],
            reactions=[],
            poll=convert_poll(obj.poll) if obj.poll else None,
        )

        broadcast_create_message(input.chat_ulid, obj, input.parent_ulid)

        return 200, data

    @staticmethod
    @router.get("/{message_ulid}", response={200: list[MessageOut], 400: ErrorOut, 500: ErrorOut})
    def list_reply(request: HttpRequest, message_ulid: str):
        log.info("request", message_ulid=message_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        replies_ret = get_replies(user_id, message_ulid)
        if replies_ret.is_err:
            message = replies_ret.err_value.message
            match replies_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(replies_ret.err_value)

        replies = replies_ret.ok_value
        data = convert_messages(replies)

        return 200, data

    @staticmethod
    @router.put("/{message_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, message_ulid: str, input: MessageUpdateIn):
        log.info("request", message_ulid=message_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        update_ret = update_message(user_id, message_ulid, input.text)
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

        chat_ulid = update_ret.ok_value
        broadcast_update_message(chat_ulid, message_ulid, input.text)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("/{message_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, message_ulid: str):
        log.info("request", message_ulid=message_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_message(user_id, message_ulid)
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

        chat_ulid = delete_ret.ok_value
        broadcast_delete_message(chat_ulid, message_ulid)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/{message_ulid}/reaction", response={200: MessageReactionOut, 400: ErrorOut, 500: ErrorOut})
    def save_reaction(request: HttpRequest, message_ulid: str, input: MessageReactionIn):
        log.info("request", message_ulid=message_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        toggle_ret = toggle_message_reaction(user_id, message_ulid, input.emoji)
        if toggle_ret.is_err:
            message = toggle_ret.err_value.message
            match toggle_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(toggle_ret.err_value)

        toggle = toggle_ret.ok_value
        reaction = toggle.reaction
        broadcast_toggle_reaction(toggle.chat_ulid, message_ulid, toggle.user_ulid, reaction)

        return 200, MessageReactionOut(emoji=reaction.emoji, reaction_count=reaction.reaction_count, is_reacted=reaction.is_reacted)

    @staticmethod
    @router.post("/{message_ulid}/poll/vote", response={200: MessagePollOut, 400: ErrorOut, 500: ErrorOut})
    def create_poll_vote(request: HttpRequest, message_ulid: str, input: MessagePollVoteIn):
        log.info("request", message_ulid=message_ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        vote_ret = vote_message_poll(user_id, message_ulid, input.option_ulids)
        if vote_ret.is_err:
            message = vote_ret.err_value.message
            match vote_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(vote_ret.err_value)

        vote = vote_ret.ok_value
        broadcast_update_poll(message_ulid, vote)

        return 200, convert_poll(vote.poll)

    @staticmethod
    @router.put("/{message_ulid}/poll/close", response={200: MessagePollOut, 400: ErrorOut, 500: ErrorOut})
    def update_poll_close(request: HttpRequest, message_ulid: str):
        log.info("request", message_ulid=message_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        close_ret = close_message_poll(user_id, message_ulid)
        if close_ret.is_err:
            message = close_ret.err_value.message
            match close_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(close_ret.err_value)

        close = close_ret.ok_value
        broadcast_update_poll(message_ulid, close)

        return 200, convert_poll(close.poll)

    @staticmethod
    @router.get("/link", response={200: list[MessageLinkOut], 500: ErrorOut})
    def list_link(request: HttpRequest, ulids: Query[list[str]]):
        log.info("request", ulids=ulids)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        links_ret = get_message_links(user_id, ulids)
        if links_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        links = links_ret.ok_value
        data = [
            MessageLinkOut(
                ulid=m.ulid,
                chat_title=m.chat_title,
                text=m.text,
                is_joinable=m.is_joinable,
                created_at=m.created_at,
                author=convert_author(m.author),
            ) for m in links
        ]

        return 200, data

    @staticmethod
    @router.post("/ai", response={200: MessageAiOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_reply(request: HttpRequest, input: MessageAiIn):
        log.info("request", chat_ulid=input.chat_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_chat_ai(user_id, input.chat_ulid, input.question, input.message_ulids, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, MessageAiOut(provider=ai.provider, model=ai.model, text=ai.text)

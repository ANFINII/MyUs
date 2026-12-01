from dataclasses import replace
from datetime import datetime
from django.utils import timezone
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.chat.validation import is_chat_ended
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.message.data import MessageData
from myus.domain.message.interface import FilterOption, MessageInterface, PageOption, SortOption
from myus.domain.message.poll.interface import MessagePollInterface
from myus.domain.message.poll.validation import is_poll_closed, validate_ends_at
from myus.domain.message.reaction.data import MessageReactionData
from myus.domain.message.reaction.interface import FilterOption as ReactionFilterOption, MessageReactionInterface, PageOption as ReactionPageOption, SortOption as ReactionSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, NotFoundError, Result
from myus.utils.enum.message import ReactionEmoji
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.transaction import atomic_result
from .convert import create_mention_notification_data, get_message_data, save_new_message_data, save_message_data, delete_message_data, get_reaction_map_data, get_poll_data, get_poll_map_data, save_poll_votes_data
from .dto import MessageDTO, MessageLinkDTO, MessagePollCreateDTO, MessagePollUpdateDTO, MessageReactionDTO, MessageReactionToggleDTO
from ....notification.convert import create_notification_data
from ....payment.membership.convert import get_chat_joinable_data
from ....user.convert import get_author_data, get_author_map_data


@Result.shield_exception()
def get_replies(user_id: int, message_ulid: str) -> Result[list[MessageDTO], AccessError]:
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageNotFound"))

    joinable_ret = get_chat_joinable_data(chats[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    if not is_joinable:
        log.warning("not joinable", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.chatNotPurchased"))

    repo = injector.get(MessageInterface)
    ids_ret = repo.get_ids(FilterOption(parent_ulid=message_ulid, is_parent=False), SortOption(is_asc=True), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    messages_ret = repo.bulk_get(ids)
    if messages_ret.is_err:
        return Result.err(messages_ret.err_value)

    messages = messages_ret.ok_value
    author_map_ret = get_author_map_data(list({m.author_id for m in messages}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    reaction_map_ret = get_reaction_map_data([m.id for m in messages], user_id)
    if reaction_map_ret.is_err:
        return Result.err(reaction_map_ret.err_value)

    reaction_map = reaction_map_ret.ok_value
    poll_map_ret = get_poll_map_data([m.id for m in messages], user_id)
    if poll_map_ret.is_err:
        return Result.err(poll_map_ret.err_value)

    poll_map = poll_map_ret.ok_value
    data = [
        MessageDTO(
            ulid=m.ulid,
            text=m.text,
            reply_count=m.reply_count,
            created_at=m.created_at,
            updated_at=m.updated_at,
            author=author_map[m.author_id],
            reply_authors=[],
            reactions=reaction_map[m.id],
            poll=poll_map.get(m.id),
        ) for m in messages
    ]

    return Result.ok(data)


@Result.shield_exception()
def get_message_links(user_id: int | None, message_ulids: list[str]) -> Result[list[MessageLinkDTO], FatalError]:
    if len(message_ulids) == 0:
        return Result.ok([])

    repo = injector.get(MessageInterface)
    ids_ret = repo.get_ids(FilterOption(message_ulids=message_ulids, is_parent=None), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    messages_ret = repo.bulk_get(ids)
    if messages_ret.is_err:
        return Result.err(messages_ret.err_value)

    messages = messages_ret.ok_value
    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get(list({m.chat_id for m in messages}))
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    chat_map = {c.id: c for c in chats if c.is_published or c.channel.owner.id == user_id}
    joinable_map: dict[int, bool] = {}
    for chat in chat_map.values():
        joinable_ret = get_chat_joinable_data(chat, user_id)
        if joinable_ret.is_err:
            return Result.err(joinable_ret.err_value)

        joinable_map[chat.id] = joinable_ret.ok_value

    author_map_ret = get_author_map_data(list({m.author_id for m in messages}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    data = [
        MessageLinkDTO(
            ulid=m.ulid,
            chat_title=chat_map[m.chat_id].title,
            text=m.text if joinable_map[m.chat_id] else "",
            is_joinable=joinable_map[m.chat_id],
            created_at=m.created_at,
            author=author_map[m.author_id],
        ) for m in messages if m.chat_id in chat_map
    ]

    return Result.ok(data)


@Result.shield_exception()
def create_message(user_id: int, chat_ulid: str, text: str, parent_ulid: str, poll: MessagePollCreateDTO | None) -> Result[MessageDTO, AccessError]:
    chat_repo = injector.get(ChatInterface)
    chat_ids_ret = chat_repo.get_ids(MediaFilterOption(ulid=chat_ulid, is_published=True), MediaSortOption(), MediaPageOption())
    if chat_ids_ret.is_err:
        return Result.err(chat_ids_ret.err_value)

    chat_ids = chat_ids_ret.ok_value
    if len(chat_ids) == 0:
        log.warning("not found", chat_ulid=chat_ulid)
        return Result.err(NotFoundError("error.messageCreateFailed"))

    chats_ret = chat_repo.bulk_get(chat_ids)
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    joinable_ret = get_chat_joinable_data(chats[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    if not is_joinable:
        log.warning("not joinable", chat_ulid=chat_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.chatNotPurchased"))

    if is_chat_ended(chats[0], timezone.localdate()):
        log.info("chat ended", chat_ulid=chat_ulid)
        return Result.err(ForbiddenError("error.chatEnded"))

    repo = injector.get(MessageInterface)

    parent_id: int | None = None
    if parent_ulid:
        parent_ids_ret = repo.get_ids(FilterOption(chat_id=chat_ids[0], message_ulid=parent_ulid, is_parent=True), SortOption(), PageOption())
        if parent_ids_ret.is_err:
            return Result.err(parent_ids_ret.err_value)

        parent_ids = parent_ids_ret.ok_value
        if len(parent_ids) == 0:
            log.warning("not found", parent_ulid=parent_ulid)
            return Result.err(NotFoundError("error.messageCreateFailed"))
        parent_id = parent_ids[0]

    if poll is not None:
        ends_at_ret = validate_ends_at(poll.ends_at, timezone.now())
        if ends_at_ret.is_err:
            return Result.err(ForbiddenError(ends_at_ret.err_value.message))

    author_ret = get_author_data(user_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    new_message = MessageData(
        id=0,
        ulid="",
        author_id=user_id,
        chat_id=chat_ids[0],
        parent_id=parent_id,
        text=text,
        reply_count=0,
        created_at=datetime.min,
        updated_at=datetime.min,
    )

    new_ids_ret = atomic_result(lambda: save_new_message_data(new_message, poll))
    if new_ids_ret.is_err:
        return Result.err(new_ids_ret.err_value)

    new_ids = new_ids_ret.ok_value
    messages_ret = repo.bulk_get(new_ids)
    if messages_ret.is_err:
        return Result.err(messages_ret.err_value)

    messages = messages_ret.ok_value
    assert len(messages) > 0, "error.messageCreateFailed"
    message = messages[0]

    reply_receiver_id = 0
    if parent_id is not None:
        parent_messages_ret = repo.bulk_get([parent_id])
        if parent_messages_ret.is_err:
            return Result.err(parent_messages_ret.err_value)

        parent_messages = parent_messages_ret.ok_value
        if len(parent_messages) > 0:
            reply_receiver_id = parent_messages[0].author_id
            notification_ret = create_notification_data(user_id, reply_receiver_id, NotificationTypeNo.REPLY, message.id, NotificationObjectType.MESSAGE)
            if notification_ret.is_err:
                log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.MESSAGE.value, object_id=message.id)

    mention_ret = create_mention_notification_data(user_id, chats[0], message, reply_receiver_id, "")
    if mention_ret.is_err:
        log.error("create failed", error=mention_ret.err_value.message, object_type=NotificationObjectType.MESSAGE.value, object_id=message.id)

    poll_map_ret = get_poll_map_data([message.id], user_id)
    if poll_map_ret.is_err:
        return Result.err(poll_map_ret.err_value)

    poll_map = poll_map_ret.ok_value
    data = MessageDTO(
        ulid=message.ulid,
        text=message.text,
        reply_count=0,
        created_at=message.created_at,
        updated_at=message.updated_at,
        author=author,
        reply_authors=[],
        reactions=[],
        poll=poll_map.get(message.id),
    )
    return Result.ok(data)


@Result.shield_exception()
def update_message(user_id: int, message_ulid: str, text: str) -> Result[str, AccessError]:
    repo = injector.get(MessageInterface)
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageUpdateFailed"))

    if message.author_id != user_id:
        log.warning("author mismatch", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.messageUpdateFailed"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageUpdateFailed"))

    joinable_ret = get_chat_joinable_data(chats[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    if not is_joinable:
        log.warning("not joinable", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.chatNotPurchased"))

    updated_message = replace(message, text=text)
    save_ret = save_message_data(updated_message)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    reply_receiver_id = 0
    if message.parent_id is not None:
        parent_messages_ret = repo.bulk_get([message.parent_id])
        if parent_messages_ret.is_err:
            return Result.err(parent_messages_ret.err_value)

        parent_messages = parent_messages_ret.ok_value
        if len(parent_messages) > 0:
            reply_receiver_id = parent_messages[0].author_id

    mention_ret = create_mention_notification_data(user_id, chats[0], updated_message, reply_receiver_id, message.text)
    if mention_ret.is_err:
        log.error("create failed", error=mention_ret.err_value.message, object_type=NotificationObjectType.MESSAGE.value, object_id=message.id)

    return Result.ok(chats[0].ulid)


@Result.shield_exception()
def delete_message(user_id: int, message_ulid: str) -> Result[str, AccessError]:
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageDeleteFailed"))

    if message.author_id != user_id:
        log.warning("author mismatch", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.messageDeleteFailed"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageDeleteFailed"))

    delete_ret = atomic_result(lambda: delete_message_data(message, user_id))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(chats[0].ulid)


@Result.shield_exception()
def toggle_message_reaction(user_id: int, message_ulid: str, emoji: ReactionEmoji) -> Result[MessageReactionToggleDTO, AccessError]:
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageNotFound"))

    joinable_ret = get_chat_joinable_data(chats[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    if not is_joinable:
        log.warning("not joinable", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.chatNotPurchased"))

    author_ret = get_author_data(user_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    repo = injector.get(MessageReactionInterface)
    ids_ret = repo.get_ids(ReactionFilterOption(message_ids=[message.id], user_id=user_id, emoji=emoji), ReactionSortOption(), ReactionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    is_reacted = len(ids) == 0
    if is_reacted:
        save_ret = repo.bulk_save([MessageReactionData(id=0, message_id=message.id, user_id=user_id, emoji=emoji, created_at=datetime.min)])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)
    else:
        delete_ret = repo.bulk_delete(ids)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    count_ids_ret = repo.get_ids(ReactionFilterOption(message_ids=[message.id], emoji=emoji), ReactionSortOption(), ReactionPageOption())
    if count_ids_ret.is_err:
        return Result.err(count_ids_ret.err_value)

    count_ids = count_ids_ret.ok_value
    data = MessageReactionToggleDTO(
        chat_ulid=chats[0].ulid,
        user_ulid=author.ulid,
        reaction=MessageReactionDTO(emoji=emoji, reaction_count=len(count_ids), is_reacted=is_reacted),
    )
    return Result.ok(data)


@Result.shield_exception()
def vote_message_poll(user_id: int, message_ulid: str, option_ulids: list[str]) -> Result[MessagePollUpdateDTO, AccessError]:
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageNotFound"))

    joinable_ret = get_chat_joinable_data(chats[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    if not is_joinable:
        log.warning("not joinable", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.chatNotPurchased"))

    poll_ret = get_poll_data(message.id)
    if poll_ret.is_err:
        return Result.err(poll_ret.err_value)

    poll = poll_ret.ok_value
    if poll is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    if is_poll_closed(poll, timezone.now()):
        return Result.err(ForbiddenError("error.pollClosed"))

    voted_option_ulids = list(dict.fromkeys(option_ulids))
    option_map = {o.ulid: o.id for o in poll.options}
    if any(u not in option_map for u in voted_option_ulids) or len(voted_option_ulids) > poll.vote_limit:
        log.warning("invalid options", message_ulid=message_ulid, option_ulids=option_ulids)
        return Result.err(ForbiddenError("error.pollVoteFailed"))

    save_ret = atomic_result(lambda: save_poll_votes_data(user_id, poll, [option_map[u] for u in voted_option_ulids]))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    author_ret = get_author_data(user_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    poll_map_ret = get_poll_map_data([message.id], user_id)
    if poll_map_ret.is_err:
        return Result.err(poll_map_ret.err_value)

    poll_map = poll_map_ret.ok_value
    data = MessagePollUpdateDTO(chat_ulid=chats[0].ulid, user_ulid=author.ulid, voted_option_ulids=voted_option_ulids, poll=poll_map[message.id])
    return Result.ok(data)


@Result.shield_exception()
def close_message_poll(user_id: int, message_ulid: str) -> Result[MessagePollUpdateDTO, AccessError]:
    message_ret = get_message_data(message_ulid)
    if message_ret.is_err:
        return Result.err(message_ret.err_value)

    message = message_ret.ok_value
    if message is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    if message.author_id != user_id:
        log.warning("author mismatch", message_ulid=message_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.pollCloseFailed"))

    chat_repo = injector.get(ChatInterface)
    chats_ret = chat_repo.bulk_get([message.chat_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=message.chat_id)
        return Result.err(NotFoundError("error.messageNotFound"))

    poll_ret = get_poll_data(message.id)
    if poll_ret.is_err:
        return Result.err(poll_ret.err_value)

    poll = poll_ret.ok_value
    if poll is None:
        return Result.err(NotFoundError("error.messageNotFound"))

    repo = injector.get(MessagePollInterface)
    save_ret = repo.bulk_save([replace(poll, is_closed=True)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    poll_map_ret = get_poll_map_data([message.id], user_id)
    if poll_map_ret.is_err:
        return Result.err(poll_map_ret.err_value)

    poll_map = poll_map_ret.ok_value
    data = MessagePollUpdateDTO(chat_ulid=chats[0].ulid, user_ulid="", voted_option_ulids=[], poll=poll_map[message.id])
    return Result.ok(data)


from myus.domain.media.chat.data import ChatData
from myus.domain.message.data import MessageData
from myus.domain.message.interface import FilterOption, MessageInterface, PageOption, SortOption
from myus.domain.message.reaction.interface import FilterOption as ReactionFilterOption, MessageReactionInterface, PageOption as ReactionPageOption, SortOption as ReactionSortOption
from myus.domain.user.interface import FilterOption as UserFilterOption, PageOption as UserPageOption, SortOption as UserSortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.message import ReactionEmoji
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.common import get_mention_ulids
from ..dto.message import MessageDTO, MessageReactionDTO
from ..notification._convert import create_notification_data, delete_notification_data
from ..user._convert import get_author_map_data


@Result.shield_exception()
def get_message_data(message_ulid: str) -> Result[MessageData | None, FatalError]:
    repo = injector.get(MessageInterface)
    ids_ret = repo.get_ids(FilterOption(message_ulid=message_ulid, is_parent=None), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", message_ulid=message_ulid)
        return Result.ok(None)

    messages_ret = repo.bulk_get(ids)
    if messages_ret.is_err:
        return Result.err(messages_ret.err_value)

    messages = messages_ret.ok_value
    return Result.ok(messages[0])


@Result.shield_exception()
def save_message_data(data: MessageData) -> Result[None, FatalError]:
    repo = injector.get(MessageInterface)
    ret = repo.bulk_save([data])
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def create_mention_notification_data(user_id: int, chat: ChatData, message: MessageData, reply_receiver_id: int) -> Result[None, FatalError]:
    ulids = get_mention_ulids(message.text)
    if len(ulids) == 0:
        return Result.ok(None)

    user_repo = injector.get(UserInterface)
    user_ids_ret = user_repo.get_ids(UserFilterOption(ulids=ulids), UserSortOption(), UserPageOption())
    if user_ids_ret.is_err:
        return Result.err(user_ids_ret.err_value)

    repo = injector.get(MessageInterface)
    user_ids = user_ids_ret.ok_value
    for receiver_id in user_ids:
        if receiver_id == reply_receiver_id:
            continue

        if receiver_id != chat.channel.owner_id:
            message_ids_ret = repo.get_ids(FilterOption(chat_id=chat.id, author_id=receiver_id, is_parent=None), SortOption(), PageOption(limit=1))
            if message_ids_ret.is_err:
                return Result.err(message_ids_ret.err_value)

            message_ids = message_ids_ret.ok_value
            if len(message_ids) == 0:
                continue

        notification_ret = create_notification_data(user_id, receiver_id, NotificationTypeNo.MENTION, message.id, NotificationObjectType.MESSAGE)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_message_data(data: MessageData, user_id: int) -> Result[None, FatalError]:
    repo = injector.get(MessageInterface)
    if data.parent_id is not None:
        notification_ret = delete_notification_data(NotificationObjectType.MESSAGE, [data.id], None, user_id)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)
    else:
        reply_ids_ret = repo.get_ids(FilterOption(parent_ulid=data.ulid, is_parent=False), SortOption(), PageOption())
        if reply_ids_ret.is_err:
            return Result.err(reply_ids_ret.err_value)

        reply_ids = reply_ids_ret.ok_value
        notification_ret = delete_notification_data(NotificationObjectType.MESSAGE, [data.id, *reply_ids])
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    delete_ret = repo.bulk_delete([data.id])
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_reaction_map_data(message_ids: list[int], user_id: int | None) -> Result[dict[int, list[MessageReactionDTO]], FatalError]:
    if len(message_ids) == 0:
        return Result.ok({})

    repo = injector.get(MessageReactionInterface)
    ids_ret = repo.get_ids(ReactionFilterOption(message_ids=message_ids), ReactionSortOption(), ReactionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    reactions_ret = repo.bulk_get(ids)
    if reactions_ret.is_err:
        return Result.err(reactions_ret.err_value)

    reactions = reactions_ret.ok_value
    data: dict[int, list[MessageReactionDTO]] = {}
    for message_id in message_ids:
        items = [r for r in reactions if r.message_id == message_id]
        data[message_id] = [
            MessageReactionDTO(
                emoji=emoji,
                reaction_count=len([r for r in items if r.emoji == emoji]),
                is_reacted=any(r.emoji == emoji and r.user_id == user_id for r in items),
            ) for emoji in ReactionEmoji if any(r.emoji == emoji for r in items)
        ]

    return Result.ok(data)


@Result.shield_exception()
def get_messages_data(chat_id: int, user_id: int | None) -> Result[list[MessageDTO], FatalError]:
    repo = injector.get(MessageInterface)
    ids_ret = repo.get_ids(FilterOption(chat_id=chat_id, is_parent=True), SortOption(is_asc=True), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    messages_ret = repo.bulk_get(ids)
    if messages_ret.is_err:
        return Result.err(messages_ret.err_value)

    messages = messages_ret.ok_value
    reply_ids_ret = repo.get_ids(FilterOption(chat_id=chat_id, is_parent=False), SortOption(is_asc=False), PageOption())
    if reply_ids_ret.is_err:
        return Result.err(reply_ids_ret.err_value)

    reply_ids = reply_ids_ret.ok_value
    replies_ret = repo.bulk_get(reply_ids)
    if replies_ret.is_err:
        return Result.err(replies_ret.err_value)

    replies = replies_ret.ok_value
    author_map_ret = get_author_map_data(list({m.author_id for m in messages} | {r.author_id for r in replies}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    reaction_map_ret = get_reaction_map_data([m.id for m in messages], user_id)
    if reaction_map_ret.is_err:
        return Result.err(reaction_map_ret.err_value)

    reaction_map = reaction_map_ret.ok_value
    data = []
    for m in messages:
        message_replies = [r for r in replies if r.parent_id == m.id]
        reply_author_ids = list(dict.fromkeys(r.author_id for r in message_replies))
        data.append(
            MessageDTO(
                ulid=m.ulid,
                reply_count=m.reply_count,
                text=m.text,
                created_at=m.created_at,
                updated_at=m.updated_at,
                author=author_map[m.author_id],
                reply_authors=[author_map[i] for i in reply_author_ids],
                reactions=reaction_map[m.id],
            )
        )

    return Result.ok(data)

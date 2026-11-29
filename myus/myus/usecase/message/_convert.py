from datetime import datetime
from django.utils import timezone
from myus.domain.media.chat.data import ChatData
from myus.domain.message.data import MessageData
from myus.domain.message.interface import FilterOption, MessageInterface, PageOption, SortOption
from myus.domain.message.poll.data import MessagePollData, MessagePollOptionData
from myus.domain.message.poll.interface import FilterOption as PollFilterOption, MessagePollInterface, PageOption as PollPageOption, SortOption as PollSortOption
from myus.domain.message.poll.validation import is_poll_closed
from myus.domain.message.poll.vote.data import MessagePollVoteData
from myus.domain.message.poll.vote.interface import FilterOption as VoteFilterOption, MessagePollVoteInterface, PageOption as VotePageOption, SortOption as VoteSortOption
from myus.domain.message.reaction.interface import FilterOption as ReactionFilterOption, MessageReactionInterface, PageOption as ReactionPageOption, SortOption as ReactionSortOption
from myus.domain.user.interface import FilterOption as UserFilterOption, PageOption as UserPageOption, SortOption as UserSortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.message import ReactionEmoji
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.common import get_mention_ulids
from ..dto.message import MessageDTO, MessagePollCreateDTO, MessagePollDTO, MessagePollOptionDTO, MessageReactionDTO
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
def save_new_message_data(data: MessageData, poll: MessagePollCreateDTO | None) -> Result[list[int], FatalError]:
    repo = injector.get(MessageInterface)
    new_ids_ret = repo.bulk_save([data])
    if new_ids_ret.is_err:
        return Result.err(new_ids_ret.err_value)

    new_ids = new_ids_ret.ok_value
    if poll is None:
        return Result.ok(new_ids)

    poll_repo = injector.get(MessagePollInterface)
    poll_ret = poll_repo.bulk_save([MessagePollData(
        id=0,
        message_id=new_ids[0],
        vote_limit=poll.vote_limit,
        is_closed=False,
        ends_at=poll.ends_at,
        created_at=datetime.min,
        options=[MessagePollOptionData(id=0, ulid="", text=t.strip(), sequence=i) for i, t in enumerate(poll.options)],
    )])
    if poll_ret.is_err:
        return Result.err(poll_ret.err_value)

    return Result.ok(new_ids)


@Result.shield_exception()
def save_message_data(data: MessageData) -> Result[None, FatalError]:
    repo = injector.get(MessageInterface)
    ret = repo.bulk_save([data])
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def create_mention_notification_data(user_id: int, chat: ChatData, message: MessageData, reply_receiver_id: int, prev_text: str) -> Result[None, FatalError]:
    prev_ulids = get_mention_ulids(prev_text)
    ulids = [u for u in get_mention_ulids(message.text) if u not in prev_ulids]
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

        if receiver_id != chat.channel.owner.id:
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
def get_poll_data(message_id: int) -> Result[MessagePollData | None, FatalError]:
    repo = injector.get(MessagePollInterface)
    ids_ret = repo.get_ids(PollFilterOption(message_ids=[message_id]), PollSortOption(), PollPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    polls_ret = repo.bulk_get(ids)
    if polls_ret.is_err:
        return Result.err(polls_ret.err_value)

    polls = polls_ret.ok_value
    return Result.ok(polls[0] if len(polls) > 0 else None)


@Result.shield_exception()
def get_poll_map_data(message_ids: list[int], user_id: int | None) -> Result[dict[int, MessagePollDTO], FatalError]:
    if len(message_ids) == 0:
        return Result.ok({})

    repo = injector.get(MessagePollInterface)
    ids_ret = repo.get_ids(PollFilterOption(message_ids=message_ids), PollSortOption(), PollPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok({})

    polls_ret = repo.bulk_get(ids)
    if polls_ret.is_err:
        return Result.err(polls_ret.err_value)

    polls = polls_ret.ok_value
    vote_repo = injector.get(MessagePollVoteInterface)
    vote_ids_ret = vote_repo.get_ids(VoteFilterOption(option_ids=[o.id for p in polls for o in p.options]), VoteSortOption(), VotePageOption())
    if vote_ids_ret.is_err:
        return Result.err(vote_ids_ret.err_value)

    vote_ids = vote_ids_ret.ok_value
    votes_ret = vote_repo.bulk_get(vote_ids)
    if votes_ret.is_err:
        return Result.err(votes_ret.err_value)

    votes = votes_ret.ok_value
    return Result.ok({p.message_id: convert_poll(p, votes, user_id) for p in polls})


@Result.shield_exception()
def save_poll_votes_data(user_id: int, poll: MessagePollData, option_ids: list[int]) -> Result[None, FatalError]:
    repo = injector.get(MessagePollVoteInterface)
    ids_ret = repo.get_ids(VoteFilterOption(option_ids=[o.id for o in poll.options], user_id=user_id), VoteSortOption(), VotePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    save_ret = repo.bulk_save([MessagePollVoteData(id=0, option_id=i, user_id=user_id, created_at=datetime.min) for i in option_ids])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


def convert_poll(poll: MessagePollData, votes: list[MessagePollVoteData], user_id: int | None) -> MessagePollDTO:
    option_ids = {o.id for o in poll.options}
    poll_votes = [v for v in votes if v.option_id in option_ids]
    return MessagePollDTO(
        vote_limit=poll.vote_limit,
        voter_count=len({v.user_id for v in poll_votes}),
        is_closed=is_poll_closed(poll, timezone.now()),
        ends_at=poll.ends_at,
        options=[
            MessagePollOptionDTO(
                ulid=o.ulid,
                text=o.text,
                vote_count=len([v for v in poll_votes if v.option_id == o.id]),
                is_voted=any(v.option_id == o.id and v.user_id == user_id for v in poll_votes),
            ) for o in poll.options
        ],
    )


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
    poll_map_ret = get_poll_map_data([m.id for m in messages], user_id)
    if poll_map_ret.is_err:
        return Result.err(poll_map_ret.err_value)

    poll_map = poll_map_ret.ok_value
    data = []
    for m in messages:
        message_replies = [r for r in replies if r.parent_id == m.id]
        reply_author_ids = list(dict.fromkeys(r.author_id for r in message_replies))
        data.append(
            MessageDTO(
                ulid=m.ulid,
                reply_count=m.reply_count,
                text=m.text,
                is_ai=m.is_ai,
                created_at=m.created_at,
                updated_at=m.updated_at,
                author=author_map[m.author_id],
                reply_authors=[author_map[i] for i in reply_author_ids],
                reactions=reaction_map[m.id],
                poll=poll_map.get(m.id),
            )
        )

    return Result.ok(data)

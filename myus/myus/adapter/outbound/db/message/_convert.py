from django_ulid.models import ulid
from myus.db.models.interaction import Message, MessagePoll, MessagePollOption
from myus.domain.message.data import MessageData, MessagePollData, MessagePollOptionData


def convert_data(obj: Message) -> MessageData:
    return MessageData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        chat_id=obj.chat_id,
        parent_id=obj.parent_id,
        text=obj.text,
        reply_count=getattr(obj, "reply_count", 0),
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        poll=convert_poll(obj.poll) if hasattr(obj, "poll") else None,
    )


def convert_poll(obj: MessagePoll) -> MessagePollData:
    return MessagePollData(
        id=obj.id,
        vote_limit=obj.vote_limit,
        is_closed=obj.is_closed,
        ends_at=obj.ends_at,
        created_at=obj.created_at,
        options=[
            MessagePollOptionData(id=o.id, ulid=o.ulid, text=o.text, sequence=o.sequence)
            for o in sorted(obj.option.all(), key=lambda o: o.sequence)
        ],
    )


def marshal_data(data: MessageData) -> Message:
    return Message(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        parent_id=data.parent_id,
        chat_id=data.chat_id,
        text=data.text,
    )


def marshal_poll(message_id: int, data: MessagePollData) -> MessagePoll:
    return MessagePoll(
        id=data.id if data.id != 0 else None,
        message_id=message_id,
        vote_limit=data.vote_limit,
        is_closed=data.is_closed,
        ends_at=data.ends_at,
    )


def marshal_option(poll_id: int, data: MessagePollOptionData) -> MessagePollOption:
    return MessagePollOption(
        poll_id=poll_id,
        text=data.text,
        sequence=data.sequence,
    )

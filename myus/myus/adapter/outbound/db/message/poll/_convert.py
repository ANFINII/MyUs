from myus.db.models.interaction import MessagePoll, MessagePollOption
from myus.domain.message.poll.data import MessagePollData, MessagePollOptionData


def convert_data(obj: MessagePoll) -> MessagePollData:
    return MessagePollData(
        id=obj.id,
        message_id=obj.message_id,
        vote_limit=obj.vote_limit,
        is_closed=obj.is_closed,
        ends_at=obj.ends_at,
        created_at=obj.created_at,
        options=[
            MessagePollOptionData(id=o.id, ulid=o.ulid, text=o.text, sequence=o.sequence)
            for o in sorted(obj.option.all(), key=lambda o: o.sequence)
        ],
    )


def marshal_data(data: MessagePollData) -> MessagePoll:
    return MessagePoll(
        id=data.id if data.id != 0 else None,
        message_id=data.message_id,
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

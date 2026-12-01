from myus.db.models.interaction import MessagePollVote
from myus.domain.message.poll.vote.data import MessagePollVoteData


def convert_data(obj: MessagePollVote) -> MessagePollVoteData:
    return MessagePollVoteData(
        id=obj.id,
        option_id=obj.option_id,
        user_id=obj.user_id,
        created_at=obj.created_at,
    )


def marshal_data(data: MessagePollVoteData) -> MessagePollVote:
    return MessagePollVote(
        id=data.id if data.id != 0 else None,
        option_id=data.option_id,
        user_id=data.user_id,
    )

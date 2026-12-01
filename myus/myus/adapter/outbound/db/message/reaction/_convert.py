from myus.db.models.interaction import MessageReaction
from myus.domain.message.reaction.data import MessageReactionData
from myus.utils.enum.message import ReactionEmoji


def convert_data(obj: MessageReaction) -> MessageReactionData:
    return MessageReactionData(
        id=obj.id,
        message_id=obj.message_id,
        user_id=obj.user_id,
        emoji=ReactionEmoji(obj.emoji),
        created_at=obj.created_at,
    )


def marshal_data(data: MessageReactionData) -> MessageReaction:
    return MessageReaction(
        id=data.id if data.id != 0 else None,
        message_id=data.message_id,
        user_id=data.user_id,
        emoji=data.emoji.value,
    )

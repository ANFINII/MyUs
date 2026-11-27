from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.message import ReactionEmoji


@dataclass(frozen=True, slots=True)
class MessageReactionData:
    id: int
    message_id: int
    user_id: int
    emoji: ReactionEmoji
    created_at: datetime

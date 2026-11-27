from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.message import ReactionEmoji
from .user import AuthorOut


class MessageCreateIn(BaseModel):
    chat_ulid: str
    text: str
    parent_ulid: str


class MessageUpdateIn(BaseModel):
    text: str


class MessageReactionIn(BaseModel):
    emoji: ReactionEmoji


class MessageReactionOut(BaseModel):
    emoji: ReactionEmoji
    reaction_count: int
    is_reacted: bool


class MessageOut(BaseModel):
    ulid: str
    reply_count: int
    text: str
    last_replied_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author: AuthorOut
    reply_authors: list[AuthorOut]
    reactions: list[MessageReactionOut]

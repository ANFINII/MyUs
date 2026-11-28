from datetime import datetime
from pydantic import BaseModel
from myus.utils.enum.message import ReactionEmoji
from .user import AuthorOut


class MessagePollCreateIn(BaseModel):
    vote_limit: int
    ends_at: datetime | None
    options: list[str]


class MessageCreateIn(BaseModel):
    chat_ulid: str
    text: str
    parent_ulid: str
    poll: MessagePollCreateIn | None


class MessageUpdateIn(BaseModel):
    text: str


class MessageReactionIn(BaseModel):
    emoji: ReactionEmoji


class MessageReactionOut(BaseModel):
    emoji: ReactionEmoji
    reaction_count: int
    is_reacted: bool


class MessagePollVoteIn(BaseModel):
    option_ulids: list[str]


class MessagePollOptionOut(BaseModel):
    ulid: str
    text: str
    vote_count: int
    is_voted: bool


class MessagePollOut(BaseModel):
    vote_limit: int
    voter_count: int
    is_closed: bool
    ends_at: datetime | None
    options: list[MessagePollOptionOut]


class MessageOut(BaseModel):
    ulid: str
    reply_count: int
    text: str
    created_at: datetime
    updated_at: datetime
    author: AuthorOut
    reply_authors: list[AuthorOut]
    reactions: list[MessageReactionOut]
    poll: MessagePollOut | None


class MessageLinkOut(BaseModel):
    ulid: str
    chat_title: str
    text: str
    is_joinable: bool
    created_at: datetime
    author: AuthorOut

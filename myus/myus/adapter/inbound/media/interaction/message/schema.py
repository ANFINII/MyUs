from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.message.validation import MESSAGE_TEXT_MAX
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.message import ReactionEmoji
from ....user.schema import AuthorOut


class MessagePollCreateIn(BaseModel):
    vote_limit: int
    ends_at: datetime | None
    options: list[str]


class MessageCreateIn(BaseModel):
    chat_ulid: str
    parent_ulid: str
    text: Annotated[str, Field(max_length=MESSAGE_TEXT_MAX)]
    poll: MessagePollCreateIn | None


class MessageAiIn(BaseModel):
    chat_ulid: str
    question: Annotated[str, Field(min_length=1, max_length=1000)]
    message_ulids: Annotated[list[str], Field(max_length=5)]
    provider: AiProvider | None = None


class MessageAiOut(BaseModel):
    provider: AiProvider
    model: str
    text: str


class MessageUpdateIn(BaseModel):
    text: Annotated[str, Field(max_length=MESSAGE_TEXT_MAX)]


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
    text: str
    reply_count: int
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

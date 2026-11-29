from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.message import ReactionEmoji
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class MessageReactionDTO:
    emoji: ReactionEmoji
    reaction_count: int
    is_reacted: bool


@dataclass(frozen=True, slots=True)
class MessagePollOptionDTO:
    ulid: str
    text: str
    vote_count: int
    is_voted: bool


@dataclass(frozen=True, slots=True)
class MessagePollDTO:
    vote_limit: int
    voter_count: int
    is_closed: bool
    ends_at: datetime | None
    options: list[MessagePollOptionDTO]


@dataclass(frozen=True, slots=True)
class MessagePollCreateDTO:
    vote_limit: int
    ends_at: datetime | None
    options: list[str]


@dataclass(frozen=True, slots=True)
class MessageDTO:
    ulid: str
    reply_count: int
    text: str
    is_ai: bool
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO
    reply_authors: list[AuthorDTO]
    reactions: list[MessageReactionDTO]
    poll: MessagePollDTO | None


@dataclass(frozen=True, slots=True)
class MessageReactionToggleDTO:
    chat_ulid: str
    user_ulid: str
    reaction: MessageReactionDTO


@dataclass(frozen=True, slots=True)
class MessagePollUpdateDTO:
    chat_ulid: str
    user_ulid: str
    voted_option_ulids: list[str]
    poll: MessagePollDTO


@dataclass(frozen=True, slots=True)
class MessageLinkDTO:
    ulid: str
    chat_title: str
    text: str
    is_joinable: bool
    created_at: datetime
    author: AuthorDTO


@dataclass(frozen=True, slots=True)
class MessageAiDTO:
    provider: AiProvider
    model: str
    text: str

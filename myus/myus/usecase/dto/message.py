from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.message import ReactionEmoji
from .user import AuthorDTO


@dataclass(frozen=True, slots=True)
class MessageReactionDTO:
    emoji: ReactionEmoji
    reaction_count: int
    is_reacted: bool


@dataclass(frozen=True, slots=True)
class MessageDTO:
    ulid: str
    reply_count: int
    text: str
    created_at: datetime
    updated_at: datetime
    author: AuthorDTO
    reply_authors: list[AuthorDTO]
    reactions: list[MessageReactionDTO]


@dataclass(frozen=True, slots=True)
class MessageReactionToggleDTO:
    chat_ulid: str
    user_ulid: str
    reaction: MessageReactionDTO


@dataclass(frozen=True, slots=True)
class MessageLinkDTO:
    ulid: str
    chat_title: str
    text: str
    is_joinable: bool
    created_at: datetime
    author: AuthorDTO

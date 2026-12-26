from dataclasses import asdict, dataclass
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from myus.utils.common.logger import log
from ..media.interaction.comment.dto import CommentDTO
from ..media.interaction.message.dto import MessageDTO, MessagePollDTO


@dataclass(frozen=True, slots=True)
class AuthorPayload:
    avatar: str
    ulid: str
    nickname: str
    follower_count: int


@dataclass(frozen=True, slots=True)
class ReactionPayload:
    emoji: str
    reaction_count: int
    is_reacted: bool


@dataclass(frozen=True, slots=True)
class PollOptionPayload:
    ulid: str
    text: str
    vote_count: int
    is_voted: bool


@dataclass(frozen=True, slots=True)
class PollPayload:
    vote_limit: int
    voter_count: int
    is_closed: bool
    ends_at: str | None
    options: list[PollOptionPayload]


@dataclass(frozen=True, slots=True)
class MessagePayload:
    ulid: str
    text: str
    created_at: str
    updated_at: str
    author: AuthorPayload
    reactions: list[ReactionPayload]
    poll: PollPayload | None


@dataclass(frozen=True, slots=True)
class NotificationPayload:
    ulid: str


@dataclass(frozen=True, slots=True)
class CommentPayload:
    ulid: str
    text: str
    created_at: str
    updated_at: str
    author: AuthorPayload


def send_to_group(group_name: str, command: str, message: dict[str, object]) -> None:
    channel_layer = get_channel_layer()
    if channel_layer is None:
        log.warning("channel_layer is None")
        return

    try:
        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                "type": "broadcast_message",
                "message": {
                    "command": command,
                    "message": message,
                },
            },
        )
    except Exception as e:
        log.error("broadcast failed", exc=e, group_name=group_name, command=command)


def broadcast_create_notification(receiver_id: int, notification_ulid: str) -> None:
    payload = NotificationPayload(ulid=notification_ulid)
    send_to_group(f"notification_{receiver_id}", "create_notification", asdict(payload))


def build_message_payload(data: MessageDTO) -> MessagePayload:
    return MessagePayload(
        ulid=data.ulid,
        text=data.text,
        created_at=data.created_at.isoformat(),
        updated_at=data.updated_at.isoformat(),
        author=AuthorPayload(
            avatar=data.author.avatar,
            ulid=data.author.ulid,
            nickname=data.author.nickname,
            follower_count=data.author.follower_count,
        ),
        reactions=[ReactionPayload(emoji=r.emoji.value, reaction_count=r.reaction_count, is_reacted=False) for r in data.reactions],
        poll=build_poll_payload(data.poll) if data.poll else None,
    )


def build_poll_payload(data: MessagePollDTO) -> PollPayload:
    return PollPayload(
        vote_limit=data.vote_limit,
        voter_count=data.voter_count,
        is_closed=data.is_closed,
        ends_at=data.ends_at.isoformat() if data.ends_at else None,
        options=[PollOptionPayload(ulid=o.ulid, text=o.text, vote_count=o.vote_count, is_voted=False) for o in data.options],
    )


def broadcast_create_comment(video_ulid: str, data: CommentDTO) -> None:
    payload = CommentPayload(
        ulid=data.ulid,
        text=data.text,
        created_at=data.created_at.isoformat(),
        updated_at=data.updated_at.isoformat(),
        author=AuthorPayload(
            avatar=data.author.avatar,
            ulid=data.author.ulid,
            nickname=data.author.nickname,
            follower_count=data.author.follower_count,
        ),
    )
    send_to_group(f"live_{video_ulid}", "create_comment", asdict(payload))

from dataclasses import asdict, dataclass
from .convert import PollPayload, send_to_group, build_message_payload, build_poll_payload
from ..media.interaction.message.dto import MessageDTO, MessagePollUpdateDTO, MessageReactionDTO


@dataclass(frozen=True, slots=True)
class UpdateMessagePayload:
    ulid: str
    text: str


@dataclass(frozen=True, slots=True)
class DeleteMessagePayload:
    ulid: str


@dataclass(frozen=True, slots=True)
class ToggleReactionPayload:
    ulid: str
    user_ulid: str
    emoji: str
    reaction_count: int
    is_reacted: bool


@dataclass(frozen=True, slots=True)
class UpdatePollPayload:
    ulid: str
    user_ulid: str
    voted_option_ulids: list[str]
    poll: PollPayload


def broadcast_create_message(chat_ulid: str, data: MessageDTO, parent_ulid: str) -> None:
    is_reply = len(parent_ulid) > 0
    command = "create_reply_message" if is_reply else "create_message"
    payload = asdict(build_message_payload(data))
    if is_reply:
        payload["parent_ulid"] = parent_ulid
    send_to_group(f"chat_detail_{chat_ulid}", command, payload)


def broadcast_update_message(chat_ulid: str, message_ulid: str, text: str) -> None:
    payload = UpdateMessagePayload(ulid=message_ulid, text=text)
    send_to_group(f"chat_detail_{chat_ulid}", "update_message", asdict(payload))


def broadcast_delete_message(chat_ulid: str, message_ulid: str) -> None:
    payload = DeleteMessagePayload(ulid=message_ulid)
    send_to_group(f"chat_detail_{chat_ulid}", "delete_message", asdict(payload))


def broadcast_toggle_reaction(chat_ulid: str, message_ulid: str, user_ulid: str, reaction: MessageReactionDTO) -> None:
    payload = ToggleReactionPayload(ulid=message_ulid, user_ulid=user_ulid, emoji=reaction.emoji.value, reaction_count=reaction.reaction_count, is_reacted=reaction.is_reacted)
    send_to_group(f"chat_detail_{chat_ulid}", "toggle_reaction", asdict(payload))


def broadcast_update_poll(message_ulid: str, data: MessagePollUpdateDTO) -> None:
    payload = UpdatePollPayload(ulid=message_ulid, user_ulid=data.user_ulid, voted_option_ulids=data.voted_option_ulids, poll=build_poll_payload(data.poll))
    send_to_group(f"chat_detail_{data.chat_ulid}", "update_poll", asdict(payload))

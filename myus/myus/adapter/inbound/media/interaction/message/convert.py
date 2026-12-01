from myus.usecase.media.interaction.message.dto import MessageDTO, MessagePollDTO
from .schema import MessageOut, MessagePollOptionOut, MessagePollOut, MessageReactionOut
from ....user.convert import convert_author


def convert_messages(objs: list[MessageDTO]) -> list[MessageOut]:
    data = [
        MessageOut(
            ulid=m.ulid,
            text=m.text,
            reply_count=m.reply_count,
            created_at=m.created_at,
            updated_at=m.updated_at,
            author=convert_author(m.author),
            reply_authors=[convert_author(a) for a in m.reply_authors],
            reactions=[MessageReactionOut(emoji=r.emoji, reaction_count=r.reaction_count, is_reacted=r.is_reacted) for r in m.reactions],
            poll=convert_poll(m.poll) if m.poll else None,
        ) for m in objs
    ]
    return data


def convert_poll(obj: MessagePollDTO) -> MessagePollOut:
    data = MessagePollOut(
        vote_limit=obj.vote_limit,
        voter_count=obj.voter_count,
        is_closed=obj.is_closed,
        ends_at=obj.ends_at,
        options=[MessagePollOptionOut(ulid=o.ulid, text=o.text, vote_count=o.vote_count, is_voted=o.is_voted) for o in obj.options],
    )
    return data

from django_ulid.models import ulid
from myus.db.models.message import Message
from myus.domain.message.data import MessageData


def convert_data(obj: Message) -> MessageData:
    return MessageData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        parent_id=obj.parent_id,
        chat_id=obj.chat_id,
        reply_count=getattr(obj, "reply_count", 0),
        text=obj.text,
        is_ai=obj.is_ai,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
    )


def marshal_data(data: MessageData) -> Message:
    return Message(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        parent_id=data.parent_id,
        chat_id=data.chat_id,
        text=data.text,
        is_ai=data.is_ai,
    )

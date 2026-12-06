from typing import Any, assert_never
from django_ulid.models import ulid
from django.utils.html import strip_tags
from myus.db.models.media import Video, Audio, Blog, Comic, Picture, Chat
from myus.db.models.notification import Notification
from myus.domain.notification.data import NotificationContentData, NotificationData
from myus.domain.payment.data import MoneyData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.functions.common import remove_ai_heads


def convert_data(obj: Notification, content_obj: Any | None, comment_media_ulids: dict[int, str]) -> NotificationData:
    content = get_content(NotificationObjectType(obj.object_type), content_obj, comment_media_ulids)

    return NotificationData(
        id=obj.id,
        ulid=str(obj.ulid),
        sender_id=obj.sender_id,
        receiver_id=obj.receiver_id or 0,
        object_type=obj.object_type,
        object_id=obj.object_id,
        type_no=obj.type_no,
        type_name=obj.type_name,
        content=content,
    )


def marshal_data(data: NotificationData) -> Notification:
    return Notification(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        sender_id=data.sender_id,
        receiver_id=data.receiver_id if data.receiver_id != 0 else None,
        object_type=data.object_type,
        object_id=data.object_id,
        type_no=data.type_no,
        type_name=data.type_name,
    )


def get_content(object_type: NotificationObjectType, obj: Any | None, comment_media_ulids: dict[int, str]) -> NotificationContentData | None:
    if obj is None:
        return None

    if object_type == NotificationObjectType.PRICE:
        price, title = obj
        return NotificationContentData(id=0, ulid=str(price.ulid), media_type=None, media_ulid="", thread_ulid="", title=title, child_title="", text="", view_count=0, price=MoneyData(amount=price.amount, currency=Currency(price.currency)))

    media_type, media_ulid, thread_ulid = get_link(object_type, obj, comment_media_ulids)
    return NotificationContentData(
        id=0,
        ulid=str(getattr(obj, "ulid", "")),
        media_type=media_type,
        media_ulid=media_ulid,
        thread_ulid=thread_ulid,
        title=str(getattr(obj, "title", "")),
        child_title="",
        text=strip_tags(remove_ai_heads(str(getattr(obj, "text", getattr(obj, "content", ""))))),
        view_count=int(getattr(obj, "view_count", 0)),
        price=None,
    )


def get_link(object_type: NotificationObjectType, obj: Any, comment_media_ulids: dict[int, str]) -> tuple[MediaType | None, str, str]:
    match object_type:
        case NotificationObjectType.VIDEO | NotificationObjectType.AUDIO | NotificationObjectType.BLOG | NotificationObjectType.COMIC | NotificationObjectType.PICTURE | NotificationObjectType.CHAT:
            return MediaType(object_type.value), str(obj.ulid), ""
        case NotificationObjectType.COMMENT:
            return MediaType(obj.type_name), comment_media_ulids[obj.id], ""
        case NotificationObjectType.MESSAGE:
            thread_ulid = obj.parent.ulid if obj.parent_id else obj.ulid
            return MediaType.CHAT, str(obj.chat.ulid), str(thread_ulid)
        case NotificationObjectType.QUIP:
            thread_ulid = obj.parent.ulid if obj.parent_id else obj.ulid
            return None, "", str(thread_ulid)
        case NotificationObjectType.FOLLOW | NotificationObjectType.PRICE:
            return None, "", ""
        case _:
            assert_never(object_type)


def get_media_model(media_type: MediaType) -> type[Video] | type[Audio] | type[Blog] | type[Comic] | type[Picture] | type[Chat]:
    match media_type:
        case MediaType.VIDEO:
            return Video
        case MediaType.AUDIO:
            return Audio
        case MediaType.BLOG:
            return Blog
        case MediaType.COMIC:
            return Comic
        case MediaType.PICTURE:
            return Picture
        case MediaType.CHAT:
            return Chat
        case _:
            assert_never(media_type)

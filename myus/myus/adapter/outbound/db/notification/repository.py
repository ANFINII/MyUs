from typing import Any, assert_never
from django.db.models import Exists, OuterRef, Q
from django.db.models.functions import Now
from django.db.models.query import QuerySet
from myus.db.models.interaction import Comment, Message, Quip
from myus.db.models.media import Video, Audio, Blog, Comic, Picture, Chat
from myus.db.models.notification import Notification
from myus.db.models.product import Price, ProductItem
from myus.db.models.user import Follow
from myus.domain.notification.data import NotificationData
from myus.domain.notification.interface import FilterOption, NotificationInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType
from ._convert import convert_data, get_media_model, marshal_data
from ..common import filter_ban_visible, get_save_new_ids, page_queryset, sort_ids


NOTIFICATION_FIELDS = ["sender_id", "receiver_id", "type_no", "type_name", "object_id", "object_type"]


def get_comment_media_ulids(comments: list[Comment]) -> dict[int, str]:
    groups: dict[MediaType, list[int]] = {}
    for c in comments:
        groups.setdefault(MediaType(c.type_name), []).append(c.object_id)

    media_ulids: dict[str, str] = {}
    for media_type, media_ids in groups.items():
        model = get_media_model(media_type)
        media_ulids.update({f"{media_type.value}:{obj_id}": str(obj_ulid) for obj_id, obj_ulid in model.objects.filter(id__in=media_ids).values_list("id", "ulid")})

    comment_media_ulids: dict[int, str] = {}
    for c in comments:
        media_ulid = media_ulids.get(f"{c.type_name}:{c.object_id}")
        if media_ulid is not None:
            comment_media_ulids[c.id] = media_ulid
    return comment_media_ulids


class NotificationRepository(NotificationInterface):
    def queryset(self) -> QuerySet[Notification]:
        return Notification.objects.select_related("sender", "receiver")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if len(filter.ids) > 0:
            q_list.append(Q(id__in=filter.ids))
        if filter.type_no is not None:
            q_list.append(Q(type_no=filter.type_no))
        if filter.object_type is not None:
            q_list.append(Q(object_type=filter.object_type))
        if filter.object_ids:
            q_list.append(Q(object_id__in=filter.object_ids))
        if filter.sender_id:
            q_list.append(Q(sender_id=filter.sender_id))
        if filter.receiver_id:
            followed = Follow.objects.filter(follower_id=filter.receiver_id, followee_id=OuterRef("sender_id"), is_active=True, created_at__lt=OuterRef("created_at"))
            q_list.append(Q(receiver_id=filter.receiver_id) | Q(Exists(followed), receiver__isnull=True))
        if filter.enabled_types:
            q_list.append(Q(type_no__in=filter.enabled_types))
        if filter.confirmed_user_id:
            q_list.append(Q(confirmed=filter.confirmed_user_id))
        if filter.exclude_user_id:
            q_list.append(~Q(deleted=filter.exclude_user_id))
        if filter.created_after is not None:
            q_list.append(Q(created_at__gt=filter.created_after))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Notification.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[NotificationData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)

        groups: dict[NotificationObjectType, list[int]] = {}
        for n in sorted_objs:
            groups.setdefault(NotificationObjectType(n.object_type), []).append(n.object_id)

        content_map: dict[str, Any] = {}
        comment_media_ulids: dict[int, str] = {}
        for object_type, obj_ids in groups.items():
            match object_type:
                case NotificationObjectType.VIDEO:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Video.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.AUDIO:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Audio.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.BLOG:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Blog.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.COMIC:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Comic.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.PICTURE:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Picture.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.CHAT:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Chat.objects.filter(filter_ban_visible("channel__owner"), id__in=obj_ids, is_published=True, published_at__lte=Now(), channel__archived_at__isnull=True)})
                case NotificationObjectType.FOLLOW:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Follow.objects.filter(id__in=obj_ids)})
                case NotificationObjectType.COMMENT:
                    comments = list(Comment.objects.filter(id__in=obj_ids, deleted_at__isnull=True))
                    comment_media_ulids.update(get_comment_media_ulids(comments))
                    content_map.update({f"{object_type.value}:{o.id}": o for o in comments if o.id in comment_media_ulids})
                case NotificationObjectType.MESSAGE:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Message.objects.select_related("chat", "parent").filter(id__in=obj_ids)})
                case NotificationObjectType.QUIP:
                    content_map.update({f"{object_type.value}:{o.id}": o for o in Quip.objects.select_related("parent").filter(filter_ban_visible("author"), id__in=obj_ids, deleted_at__isnull=True)})
                case NotificationObjectType.PRICE:
                    prices = list(Price.objects.filter(id__in=obj_ids))
                    channel_names = {i.product_id: i.channel.name for i in ProductItem.objects.select_related("channel").filter(product_id__in=[p.product_id for p in prices], channel__isnull=False) if i.channel is not None}
                    content_map.update({f"{object_type.value}:{p.id}": (p, channel_names[p.product_id]) for p in prices if p.product_id in channel_names})
                case _:
                    assert_never(object_type)

        return Result.ok([
            convert_data(obj, content_map.get(f"{obj.object_type}:{obj.object_id}"), comment_media_ulids)
            for obj in sorted_objs
        ])

    @Result.shield_exception()
    def bulk_save(self, objs: list[NotificationData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, NOTIFICATION_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        Notification.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def delete_by_user(self, ulid: str, user_id: int) -> Result[None, FatalError]:
        obj = Notification.objects.filter(ulid=ulid).first()
        if obj is None:
            return Result.ok(None)
        obj.confirmed.add(user_id)
        obj.deleted.add(user_id)
        return Result.ok(None)

    @Result.shield_exception()
    def confirm(self, ulid: str, user_id: int) -> Result[None, FatalError]:
        obj = Notification.objects.filter(ulid=ulid).first()
        if obj is None:
            return Result.ok(None)
        obj.confirmed.add(user_id)
        return Result.ok(None)

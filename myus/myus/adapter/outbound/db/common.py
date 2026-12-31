from datetime import datetime
from typing import Protocol
from django.db import transaction
from django.db.models import Count, F, IntegerField, Model, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce
from django.db.models.query import QuerySet
from django.utils import timezone
from myus.db.models.interaction import Like, Quip, QuipRepost
from myus.domain.user.ban import ban_hidden_since
from myus.utils.enum.like import LikeObjectType


class PageOption(Protocol):
    @property
    def limit(self) -> int: ...

    @property
    def offset(self) -> int: ...


def sort_ids[T: Model](objs: list[T], ids: list[int]) -> list[T]:
    obj_map = {obj.pk: obj for obj in objs}
    return [obj_map[id] for id in ids if id in obj_map]


def page_queryset[T: Model](qs: QuerySet[T], page: PageOption) -> QuerySet[T]:
    if page.limit == 0:
        return qs[page.offset:]
    return qs[page.offset:page.offset + page.limit]


def filter_ban_visible(user_field: str) -> Q:
    return Q(**{f"{user_field}__banned_at__isnull": True}) | Q(**{f"{user_field}__banned_at__gt": ban_hidden_since(timezone.now())})


def get_save_new_ids[T: Model](models: list[T], update_fields: list[str]) -> list[int]:
    new_models = [m for m in models if m.pk is None]
    existing_models = [m for m in models if m.pk is not None]

    with transaction.atomic():
        for m in new_models:
            m.save(force_insert=True)

        if len(existing_models) > 0:
            type(existing_models[0])._default_manager.bulk_create(existing_models, update_conflicts=True, update_fields=update_fields)

    return [m.pk for m in new_models]


def increment_count[T: Model](model: type[T], id: int, field: str) -> int:
    objs = model._default_manager.filter(pk=id)
    objs.update(**{field: F(field) + 1})
    count = objs.values_list(field, flat=True).first()
    return count if count is not None else 0


def like_count_expression(object_type: LikeObjectType) -> Coalesce:
    likes = Like.objects.filter(object_type=object_type, object_id=OuterRef("pk")).order_by().values("object_type").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(likes, output_field=IntegerField()), Value(0))


def repost_count_expression() -> Coalesce:
    reposts = QuipRepost.objects.filter(quip_id=OuterRef("pk")).order_by().values("quip_id").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(reposts, output_field=IntegerField()), Value(0))


def like_recent_expression(object_type: LikeObjectType, since: datetime) -> Coalesce:
    likes = Like.objects.filter(object_type=object_type, object_id=OuterRef("pk"), created_at__gte=since).order_by().values("object_type").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(likes, output_field=IntegerField()), Value(0))


def repost_recent_expression(since: datetime) -> Coalesce:
    reposts = QuipRepost.objects.filter(quip_id=OuterRef("pk"), created_at__gte=since).order_by().values("quip_id").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(reposts, output_field=IntegerField()), Value(0))


def reply_recent_expression(since: datetime) -> Coalesce:
    replies = Quip.objects.filter(parent_id=OuterRef("pk"), deleted_at__isnull=True, created_at__gte=since).order_by().values("parent_id").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(replies, output_field=IntegerField()), Value(0))

from typing import Protocol
from django.db import transaction
from django.db.models import Count, IntegerField, Model, OuterRef, Subquery, Value
from django.db.models.functions import Coalesce
from django.db.models.query import QuerySet
from myus.db.models.interaction import Like, QuipRepost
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


def get_save_new_ids[T: Model](models: list[T], update_fields: list[str]) -> list[int]:
    new_models = [m for m in models if m.pk is None]
    existing_models = [m for m in models if m.pk is not None]

    with transaction.atomic():
        for m in new_models:
            m.save(force_insert=True)

        if len(existing_models) > 0:
            type(existing_models[0])._default_manager.bulk_create(existing_models, update_conflicts=True, update_fields=update_fields)

    return [m.pk for m in new_models]


def like_count_expression(object_type: LikeObjectType) -> Coalesce:
    likes = Like.objects.filter(object_type=object_type, object_id=OuterRef("pk")).order_by().values("object_type").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(likes, output_field=IntegerField()), Value(0))


def repost_count_expression() -> Coalesce:
    reposts = QuipRepost.objects.filter(quip_id=OuterRef("pk")).order_by().values("quip_id").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(reposts, output_field=IntegerField()), Value(0))

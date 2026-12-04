from django.db import transaction
from django.db.models import Count, Q, F
from django.db.models.query import QuerySet
from myus.db.models.media import Chat
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.chat.validation import validate
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from ._convert import convert_data, marshal_data
from ..common import delete_hashtags, filter_queryset, get_hashtags, get_ids_queryset, is_media_liked, like_count_expression, save_hashtags, toggle_media_like
from ...common import get_save_new_ids, sort_ids


CHAT_FIELDS = ["channel_id", "category_id", "title", "content", "ends_on", "sale_ends_on", "is_limited", "is_published", "published_at", "updated_at"]


class ChatRepository(ChatInterface):
    def queryset(self) -> QuerySet[Chat]:
        return Chat.objects.select_related("channel", "channel__owner", "category").annotate(
            like_count=like_count_expression(MediaType.CHAT),
            thread_total=Count("message", distinct=True, filter=Q(message__parent__isnull=True)),
            joined_total=Count("message__author", distinct=True),
        )

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = get_ids_queryset(Chat.objects.all(), filter, sort, page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[ChatData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        hashtags = get_hashtags(MediaType.CHAT, ids)
        return Result.ok([convert_data(obj, hashtags[obj.id]) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[ChatData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        with transaction.atomic():
            new_ids = get_save_new_ids(models, CHAT_FIELDS)
            save_hashtags(MediaType.CHAT, [(model.pk, obj.hashtags) for obj, model in zip(objs, models)])

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        with transaction.atomic():
            delete_hashtags(MediaType.CHAT, ids)
            Chat.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def is_liked(self, media_id: int, user_id: int) -> Result[bool, FatalError]:
        return Result.ok(is_media_liked(MediaType.CHAT, media_id, user_id))

    @Result.shield_exception()
    def save_like(self, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
        return Result.ok(toggle_media_like(MediaType.CHAT, media_id, user_id))

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        qs = filter_queryset(Chat.objects.all(), filter)
        return Result.ok(qs.count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Chat.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Chat.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)

from datetime import datetime, timedelta
from django.db import transaction
from django.db.models import Count, F, IntegerField, OuterRef, Prefetch, Q, Subquery, Value
from django.db.models.functions import Coalesce
from django.db.models.query import QuerySet
from django.utils import timezone
from myus.db.models.interaction import Quip, QuipBookmark, QuipHashtag, QuipImage, QuipNote
from myus.domain.quip.data import QuipData, QuipHashtagTrendData, QuipImageData, QuipNoteData
from myus.domain.quip.interface import FilterOption, PageOption, QuipInterface, SortOption, SortType
from myus.domain.quip.validation import validate
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from ._convert import convert_data, marshal_data, marshal_hashtag_data, marshal_image_data, marshal_note_data
from ..common import filter_ban_visible, get_save_new_ids, like_count_expression, like_recent_expression, page_queryset, reply_recent_expression, repost_count_expression, repost_recent_expression, sort_ids


QUIP_IMAGE_FIELDS = ["sequence"]
QUIP_NOTE_FIELDS = ["text", "sequence"]
TRENDING_DAYS = 7
TRENDING_LIKE_WEIGHT = 10
TRENDING_REPLY_WEIGHT = 5
TRENDING_REPOST_WEIGHT = 8
QUIP_FIELDS = ["author_id", "channel_id", "parent_id", "text", "edited_at", "pinned_at", "deleted_at", "updated_at"]


def reply_count_expression() -> Coalesce:
    replies = Quip.objects.filter(parent_id=OuterRef("pk"), deleted_at__isnull=True).order_by().values("parent_id").annotate(count=Count("id")).values("count")
    return Coalesce(Subquery(replies, output_field=IntegerField()), Value(0))


class QuipRepository(QuipInterface):
    def queryset(self) -> QuerySet[Quip]:
        images_prefetch = Prefetch("images", queryset=QuipImage.objects.order_by("sequence"))
        notes_prefetch = Prefetch("notes", queryset=QuipNote.objects.order_by("sequence"))
        hashtags_prefetch = Prefetch("hashtags", queryset=QuipHashtag.objects.order_by("sequence"))
        return Quip.objects.prefetch_related(images_prefetch, notes_prefetch, hashtags_prefetch).annotate(like_count=like_count_expression(LikeObjectType.QUIP), repost_count=repost_count_expression(), reply_count=reply_count_expression())

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = [filter_ban_visible("author")]
        if filter.id:
            q_list.append(Q(id=filter.id))
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if filter.author_id:
            q_list.append(Q(author_id=filter.author_id))
        if filter.author_ids and filter.channel_ids:
            q_list.append(Q(author_id__in=filter.author_ids) | Q(channel_id__in=filter.channel_ids))
        elif filter.author_ids:
            q_list.append(Q(author_id__in=filter.author_ids))
        elif filter.channel_ids:
            q_list.append(Q(channel_id__in=filter.channel_ids))
        if filter.hashtag:
            q_list.append(Q(hashtags__name=filter.hashtag))
        if filter.search:
            q_list.append(Q(text__icontains=filter.search))
        if filter.parent_id:
            q_list.append(Q(parent_id=filter.parent_id))
        if filter.is_parent is not None:
            q_list.append(Q(parent__isnull=filter.is_parent))
        if filter.is_pinned is not None:
            q_list.append(Q(pinned_at__isnull=not filter.is_pinned))
        if filter.bookmark_user_id:
            q_list.append(Q(id__in=QuipBookmark.objects.filter(user_id=filter.bookmark_user_id).values("quip_id")))

        qs = Quip.objects.filter(deleted_at__isnull=True, *q_list)
        if sort.sort_type == SortType.TRENDING:
            since = timezone.now() - timedelta(days=TRENDING_DAYS)
            score = like_recent_expression(LikeObjectType.QUIP, since) * TRENDING_LIKE_WEIGHT + reply_recent_expression(since) * TRENDING_REPLY_WEIGHT + repost_recent_expression(since) * TRENDING_REPOST_WEIGHT
            qs = qs.annotate(trend_score=score).filter(trend_score__gt=0).order_by("-trend_score", "-created_at")
        elif sort.sort_type == SortType.BOOKMARKED:
            bookmarked_at = QuipBookmark.objects.filter(quip_id=OuterRef("pk"), user_id=filter.bookmark_user_id).values("created_at")[:1]
            qs = qs.annotate(bookmarked_at=Subquery(bookmarked_at)).order_by("-bookmarked_at")
        else:
            field_name = sort.sort_type.name.lower()
            order_by_key = field_name if sort.is_asc else f"-{field_name}"
            pinned_keys = [F("pinned_at").desc(nulls_last=True)] if sort.is_pinned_first else []
            qs = qs.order_by(*pinned_keys, order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[QuipData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[QuipData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]

        with transaction.atomic():
            new_ids = get_save_new_ids(models, QUIP_FIELDS)
            for obj, model in zip(objs, models):
                save_images(model.id, obj.images)
                save_notes(model.id, obj.notes)
                save_hashtags(model.id, obj.hashtags)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def get_trend_hashtags(self, since: datetime, limit: int) -> Result[list[QuipHashtagTrendData], FatalError]:
        rows = QuipHashtag.objects.filter(filter_ban_visible("quip__author"), quip__deleted_at__isnull=True, quip__parent__isnull=True, quip__created_at__gte=since).values("name").annotate(count=Count("id")).order_by("-count", "name")[:limit]
        return Result.ok([QuipHashtagTrendData(name=r["name"], count=r["count"]) for r in rows])


def save_images(quip_id: int, images: list[QuipImageData]) -> None:
    kept_ids = [i.id for i in images if i.id != 0]
    QuipImage.objects.filter(quip_id=quip_id).exclude(id__in=kept_ids).delete()
    QuipImage.objects.filter(quip_id=quip_id).update(sequence=-F("sequence") - 1)

    models = [marshal_image_data(image, quip_id, seq) for seq, image in enumerate(images)]
    get_save_new_ids([m for m in models if m.id is not None], QUIP_IMAGE_FIELDS)
    QuipImage.objects.bulk_create([m for m in models if m.id is None])


def save_notes(quip_id: int, notes: list[QuipNoteData]) -> None:
    kept_ids = [n.id for n in notes if n.id != 0]
    QuipNote.objects.filter(quip_id=quip_id).exclude(id__in=kept_ids).delete()
    QuipNote.objects.filter(quip_id=quip_id).update(sequence=-F("sequence") - 1)

    models = [marshal_note_data(note, quip_id, seq) for seq, note in enumerate(notes)]
    get_save_new_ids([m for m in models if m.id is not None], QUIP_NOTE_FIELDS)
    QuipNote.objects.bulk_create([m for m in models if m.id is None])


def save_hashtags(quip_id: int, hashtags: list[str]) -> None:
    QuipHashtag.objects.filter(quip_id=quip_id).delete()
    QuipHashtag.objects.bulk_create([marshal_hashtag_data(name, quip_id, seq) for seq, name in enumerate(hashtags)])

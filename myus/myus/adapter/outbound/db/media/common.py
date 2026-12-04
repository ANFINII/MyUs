from datetime import datetime, timedelta
from typing import TypeVar, cast
from django.db.models import Case, Exists, ExpressionWrapper, F, FloatField, Func, Model, OuterRef, Q, Subquery, Value, When
from django.db.models.expressions import Combinable, CombinedExpression
from django.db.models.functions import Coalesce, Greatest, Least, Now
from django.db.models.query import QuerySet
from django.utils import timezone
from myus.db.models.channel import Subscribe
from myus.db.models.interaction import Like
from myus.db.models.collection import WatchHistory
from myus.db.models.metadata import MediaHashtag
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.common import FilterOption, PageOption, SortOption, SortType
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import MediaType
from ..common import like_count_expression, page_queryset


RECOMMEND_DAYS = 200
SUBSCRIBE_BOOST = 2.0
PREFERENCE_DAYS = 30
CATEGORY_BOOST = 1.5
HASHTAG_BOOST = 1.5
WATCHED_PENALTY = 0.5
WATCH_FULL_SECONDS = 60
LIKE_FRESH_DAYS = 7
LIKE_MIN_STRENGTH = 0.5

T = TypeVar("T", bound=Model)


class DaysSince(Func):
    template = "(TIMESTAMPDIFF(DAY, %(expressions)s) + 1)"


def filter_recommend(media_type: MediaType) -> Q:
    is_liked = Exists(Like.objects.filter(object_type=media_type, object_id=OuterRef("pk")))
    return Q(is_liked, created_at__gte=timezone.now() - timedelta(days=RECOMMEND_DAYS))


def filter_search(search: str, media_type: MediaType) -> Q:
    object_ids = MediaHashtag.objects.filter(media_type=media_type, hashtag__name=search).values("object_id")
    return Q(title__icontains=search) | Q(id__in=object_ids)


def filter_q_list(filter: FilterOption, media_type: MediaType) -> list[Q]:
    q_list: list[Q] = []
    if filter.ulid:
        q_list.append(Q(ulid=filter.ulid))
    if len(filter.ids) > 0:
        q_list.append(Q(id__in=filter.ids))
    if len(filter.ulids) > 0:
        q_list.append(Q(ulid__in=filter.ulids))
    if filter.is_published is not None:
        q_list.append(Q(is_published=filter.is_published))
    if filter.is_published:
        q_list.append(Q(published_at__lte=Now()))
        q_list.append(Q(channel__archived_at__isnull=True))
    if filter.owner_id:
        q_list.append(Q(channel__owner_id=filter.owner_id))
    if filter.channel_id:
        q_list.append(Q(channel_id=filter.channel_id))
    if filter.channel_ulid:
        q_list.append(Q(channel__ulid=filter.channel_ulid))
    if filter.category_id:
        q_list.append(Q(category__id=filter.category_id))
    if filter.is_recommend:
        q_list.append(filter_recommend(media_type))
    if filter.search:
        q_list.append(filter_search(filter.search, media_type))
    if filter.exclude_id:
        q_list.append(~Q(id=filter.exclude_id))
    return q_list


def filter_queryset(qs: QuerySet[T], filter: FilterOption) -> QuerySet[T]:
    filtered_qs = qs.filter(*filter_q_list(filter, MediaType(qs.model.__name__)))
    if filter.search or filter.is_recommend or filter.category_id:
        return qs.filter(id__in=filtered_qs.values("id"))
    return filtered_qs


def boost_expression(condition: Exists, boost: float) -> Case:
    return Case(When(condition, then=Value(boost)), default=Value(1.0), output_field=FloatField())


def watch_strength_expression(media_type: MediaType, user_id: int, since: datetime, object_ref: OuterRef) -> Coalesce:
    strength: Combinable = Value(1.0)
    if media_type in (MediaType.VIDEO, MediaType.AUDIO):
        strength = Least(F("seconds"), Value(WATCH_FULL_SECONDS)) / Value(float(WATCH_FULL_SECONDS))

    watched = WatchHistory.objects.filter(user_id=user_id, media_type=media_type, watched_at__gte=since, object_id=object_ref).annotate(strength=ExpressionWrapper(strength, output_field=FloatField())).values("strength")[:1]
    return Coalesce(Subquery(watched, output_field=FloatField()), Value(0.0))


def like_strength_expression(media_type: MediaType, user_id: int, since: datetime, object_ref: OuterRef) -> Coalesce:
    days = DaysSince(F("created_at"), Now(), output_field=FloatField()) - Value(1.0)
    strength = Value(1.0) - Value(1.0 - LIKE_MIN_STRENGTH) * Greatest(days - Value(float(LIKE_FRESH_DAYS)), Value(0.0)) / Value(float(PREFERENCE_DAYS - LIKE_FRESH_DAYS))
    liked = Like.objects.filter(user_id=user_id, object_type=media_type, created_at__gte=since, object_id=object_ref).annotate(strength=ExpressionWrapper(strength, output_field=FloatField())).values("strength")[:1]
    return Coalesce(Subquery(liked, output_field=FloatField()), Value(0.0))


def boost_by_strength(boost: float, strength: Subquery) -> CombinedExpression:
    return Value(1.0) + Value(boost - 1.0) * Coalesce(strength, Value(0.0))


def preference_expression(model: type[Model], media_type: MediaType, user_id: int) -> CombinedExpression:
    since = timezone.now() - timedelta(days=PREFERENCE_DAYS)
    watched_ids = WatchHistory.objects.filter(user_id=user_id, media_type=media_type, watched_at__gte=since).values("object_id")
    liked_ids = Like.objects.filter(user_id=user_id, object_type=media_type, created_at__gte=since).values("object_id")
    interest = Greatest(watch_strength_expression(media_type, user_id, since, OuterRef("pk")), like_strength_expression(media_type, user_id, since, OuterRef("pk")))
    category_strength = model._default_manager.filter(Q(id__in=watched_ids) | Q(id__in=liked_ids), category_id=OuterRef("category_id")).annotate(strength=interest).order_by("-strength").values("strength")[:1]
    object_interest = Greatest(watch_strength_expression(media_type, user_id, since, OuterRef("object_id")), like_strength_expression(media_type, user_id, since, OuterRef("object_id")))
    own_hashtag_ids = MediaHashtag.objects.filter(media_type=media_type, object_id=OuterRef(OuterRef("pk"))).values("hashtag_id")
    hashtag_strength = MediaHashtag.objects.filter(Q(object_id__in=watched_ids) | Q(object_id__in=liked_ids), media_type=media_type, hashtag_id__in=own_hashtag_ids).annotate(strength=object_interest).order_by("-strength").values("strength")[:1]
    is_watched = Exists(WatchHistory.objects.filter(user_id=user_id, media_type=media_type, object_id=OuterRef("pk")))
    return boost_by_strength(CATEGORY_BOOST, Subquery(category_strength, output_field=FloatField())) * boost_by_strength(HASHTAG_BOOST, Subquery(hashtag_strength, output_field=FloatField())) * boost_expression(is_watched, WATCHED_PENALTY)


def score_expression(model: type[Model], media_type: MediaType, sort: SortOption, is_recommend: bool) -> CombinedExpression:
    like_count = like_count_expression(LikeObjectType(media_type.value))
    if is_recommend:
        days_since = DaysSince(F("created_at"), Now(), output_field=FloatField())
        return like_count * 1000.0 / (F("view_count") + 1) / days_since

    base = F("view_count") + like_count * 10 + F("view_count") * like_count / (F("view_count") + 1) * 20
    user_id = sort.user_id
    if user_id is None:
        return base

    is_subscribed = Exists(Subscribe.objects.filter(user_id=user_id, channel=OuterRef("channel"), is_active=True))
    multiplier = Case(When(is_subscribed, then=Value(SUBSCRIBE_BOOST)), default=Value(1.0), output_field=FloatField())
    return base * multiplier * preference_expression(model, media_type, user_id)


def sort_queryset(qs: QuerySet[T], sort: SortOption, is_recommend: bool = False) -> QuerySet[T]:
    if sort.sort_type == SortType.SCORE:
        score = ExpressionWrapper(score_expression(qs.model, MediaType(qs.model.__name__), sort, is_recommend), output_field=FloatField())
        qs = cast(QuerySet[T], qs.annotate(score=score))
        key = "score"
    else:
        key = sort.sort_type.name.lower()

    keys = [key] if key == "id" else [key, "id"]
    order_by_keys = [k if sort.is_asc else f"-{k}" for k in keys]
    return qs.order_by(*order_by_keys)


def get_ids_queryset(qs: QuerySet[T], filter: FilterOption, sort: SortOption, page: PageOption) -> QuerySet[T]:
    qs = filter_queryset(qs, filter)
    qs = sort_queryset(qs, sort, filter.is_recommend)
    return page_queryset(qs, page)


def get_hashtags(media_type: MediaType, ids: list[int]) -> dict[int, list[HashtagData]]:
    hashtags: dict[int, list[HashtagData]] = {id: [] for id in ids}
    for obj in MediaHashtag.objects.filter(media_type=media_type, object_id__in=ids).select_related("hashtag").order_by("sequence"):
        hashtags[obj.object_id].append(HashtagData(id=obj.hashtag.id, ulid=obj.hashtag.ulid, name=obj.hashtag.name))
    return hashtags


def save_hashtags(media_type: MediaType, media_hashtags: list[tuple[int, list[HashtagData]]]) -> None:
    delete_hashtags(media_type, [media_id for media_id, _ in media_hashtags])
    MediaHashtag.objects.bulk_create([
        MediaHashtag(media_type=media_type, object_id=media_id, hashtag_id=hashtag.id, sequence=seq)
        for media_id, hashtags in media_hashtags
        for seq, hashtag in enumerate(hashtags)
    ])


def delete_hashtags(media_type: MediaType, ids: list[int]) -> None:
    MediaHashtag.objects.filter(media_type=media_type, object_id__in=ids).delete()

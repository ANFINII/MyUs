from datetime import date, datetime, timedelta
from typing import cast
from django.db.models import Case, Exists, ExpressionWrapper, F, FloatField, Func, IntegerField, Model, OuterRef, Q, Subquery, Sum, Value, When
from django.db.models.expressions import Combinable, CombinedExpression
from django.db.models.functions import Coalesce, Greatest, Least, Now
from django.db.models.query import QuerySet
from django.utils import timezone
from django.utils.timezone import localdate
from myus.db.models.analytics import AnalyticsDaily
from myus.db.models.channel import Channel, Subscribe
from myus.db.models.interaction import Like
from myus.db.models.collection import WatchHistory
from myus.db.models.metadata import Category, MediaHashtag
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.common import FilterOption, PageOption, SortOption, SortType
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import MediaType
from ..common import filter_ban_visible, like_count_expression, page_queryset


TRENDING_DAYS = 7
TRENDING_MIN_VIEWS = 10
TRENDING_VIEW_WEIGHT = 1
TRENDING_LIKE_WEIGHT = 10
TRENDING_COMMENT_WEIGHT = 5
SUBSCRIBE_BOOST = 2.0
PREFERENCE_DAYS = 30
CATEGORY_BOOST = 1.5
HASHTAG_BOOST = 1.5
WATCHED_PENALTY = 0.5
WATCH_FULL_SECONDS = 60
LIKE_FRESH_DAYS = 7
LIKE_MIN_STRENGTH = 0.5


class DaysSince(Func):
    template = "(TIMESTAMPDIFF(DAY, %(expressions)s) + 1)"


def channel_data(obj: Channel) -> ChannelData:
    return ChannelData(
        id=obj.id,
        ulid=obj.ulid,
        avatar=obj.avatar.name or "",
        name=obj.name,
        description=obj.description,
        subscriber_count=obj.subscriber_count,
        is_default=obj.is_default,
        archived_at=obj.archived_at,
        created_at=obj.created_at,
        owner=ChannelOwnerData(
            id=obj.owner_id,
            ulid=obj.owner.ulid,
            nickname=obj.owner.nickname,
            avatar=obj.owner.avatar.name or "",
            banned_at=obj.owner.banned_at,
        ),
    )


def category_data(obj: Category) -> CategoryData:
    return CategoryData(
        id=obj.id,
        ulid=obj.ulid,
        jp_name=obj.jp_name,
        en_name=obj.en_name,
    )


def filter_trending(media_type: MediaType) -> Q:
    since = localdate() - timedelta(days=TRENDING_DAYS - 1)
    viewed = AnalyticsDaily.objects.filter(analytics__object_type=media_type.value, metric=AnalyticsMetric.VIEW, counted_on__gte=since).values("analytics__object_id").annotate(total=Sum("count")).filter(total__gte=TRENDING_MIN_VIEWS).values("analytics__object_id")
    return Q(id__in=viewed)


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
    if filter.is_limited is not None:
        q_list.append(Q(is_limited=filter.is_limited))
    if filter.is_published_setting is not None:
        q_list.append(Q(is_published=filter.is_published_setting))
    if filter.is_published is not None:
        q_list.append(Q(is_published=filter.is_published))
    if filter.is_published:
        q_list.append(Q(published_at__lte=Now()))
        q_list.append(Q(channel__archived_at__isnull=True))
        q_list.append(filter_ban_visible("channel__owner"))
    if filter.owner_id:
        q_list.append(Q(channel__owner_id=filter.owner_id))
    if filter.channel_id:
        q_list.append(Q(channel_id=filter.channel_id))
    if filter.channel_ulid:
        q_list.append(Q(channel__ulid=filter.channel_ulid))
    if filter.category_id:
        q_list.append(Q(category__id=filter.category_id))
    if filter.category_ulid:
        q_list.append(Q(category__ulid=filter.category_ulid))
    if filter.is_trending:
        q_list.append(filter_trending(media_type))
    if filter.search:
        q_list.append(filter_search(filter.search, media_type))
    if filter.exclude_id:
        q_list.append(~Q(id=filter.exclude_id))
    return q_list


def filter_queryset[T: Model](qs: QuerySet[T], filter: FilterOption) -> QuerySet[T]:
    filtered_qs = qs.filter(*filter_q_list(filter, MediaType(qs.model.__name__)))
    if filter.search or filter.is_trending or filter.category_id:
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


def trending_total_expression(media_type: MediaType, from_on: date, to_on: date) -> Greatest:
    weighted = Case(
        When(metric=AnalyticsMetric.VIEW, then=F("count") * TRENDING_VIEW_WEIGHT),
        When(metric=AnalyticsMetric.LIKE, then=F("count") * TRENDING_LIKE_WEIGHT),
        When(metric=AnalyticsMetric.UNLIKE, then=F("count") * -TRENDING_LIKE_WEIGHT),
        When(metric=AnalyticsMetric.COMMENT, then=F("count") * TRENDING_COMMENT_WEIGHT),
        default=Value(0),
        output_field=IntegerField(),
    )
    totals = AnalyticsDaily.objects.filter(analytics__object_type=media_type.value, analytics__object_id=OuterRef("pk"), counted_on__gte=from_on, counted_on__lte=to_on).values("analytics__object_id").annotate(total=Sum(weighted)).values("total")
    return Greatest(Coalesce(Subquery(totals, output_field=FloatField()), Value(0.0)), Value(0.0))


def trending_score_expression(media_type: MediaType) -> CombinedExpression:
    today = localdate()
    recent = trending_total_expression(media_type, today - timedelta(days=TRENDING_DAYS - 1), today)
    previous = trending_total_expression(media_type, today - timedelta(days=TRENDING_DAYS * 2 - 1), today - timedelta(days=TRENDING_DAYS))
    return recent / Greatest(previous, Value(1.0))


def score_expression(model: type[Model], media_type: MediaType, sort: SortOption, is_trending: bool) -> CombinedExpression:
    if is_trending:
        return trending_score_expression(media_type)

    like_count = like_count_expression(LikeObjectType(media_type.value))

    base = F("view_count") + like_count * 10 + F("view_count") * like_count / (F("view_count") + 1) * 20
    user_id = sort.user_id
    if user_id is None:
        return base

    is_subscribed = Exists(Subscribe.objects.filter(user_id=user_id, channel=OuterRef("channel"), is_active=True))
    multiplier = Case(When(is_subscribed, then=Value(SUBSCRIBE_BOOST)), default=Value(1.0), output_field=FloatField())
    return base * multiplier * preference_expression(model, media_type, user_id)


def sort_queryset[T: Model](qs: QuerySet[T], sort: SortOption, is_trending: bool = False) -> QuerySet[T]:
    if sort.sort_type == SortType.SCORE:
        score = ExpressionWrapper(score_expression(qs.model, MediaType(qs.model.__name__), sort, is_trending), output_field=FloatField())
        qs = cast(QuerySet[T], qs.annotate(score=score))
        key = "score"
    elif sort.sort_type == SortType.LIKE_COUNT:
        qs = cast(QuerySet[T], qs.annotate(like_count=like_count_expression(LikeObjectType(qs.model.__name__))))
        key = "like_count"
    elif sort.sort_type == SortType.ENDS_ON:
        qs = cast(QuerySet[T], qs.annotate(ends_order=Coalesce(F("ends_on"), Value(date.max))))
        key = "ends_order"
    else:
        key = sort.sort_type.name.lower()

    keys = [key] if key == "id" else [key, "id"]
    order_by_keys = [k if sort.is_asc else f"-{k}" for k in keys]
    return qs.order_by(*order_by_keys)


def get_ids_queryset[T: Model](qs: QuerySet[T], filter: FilterOption, sort: SortOption, page: PageOption) -> QuerySet[T]:
    qs = filter_queryset(qs, filter)
    qs = sort_queryset(qs, sort, filter.is_trending)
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

from django.db import transaction
from django.db.models import Case, F, When
from django.db.models.query import QuerySet
from myus.db.models.media import Video
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.media.video.validation import validate
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from myus.utils.enum.media import EncodeStatus, MediaType, VideoType
from myus.utils.functions.live import is_live_enabled
from ._convert import convert_data, marshal_data
from ..common import delete_hashtags, filter_queryset, get_hashtags, get_ids_queryset, save_hashtags
from ...common import get_save_new_ids, like_count_expression, page_queryset, sort_ids


VIDEO_FIELDS = ["channel_id", "category_id", "title", "content", "type", "thumbnail", "video", "convert", "encode_status", "is_limited", "is_published", "published_at", "updated_at"]


class VideoRepository(VideoInterface):
    def queryset(self) -> QuerySet[Video]:
        return Video.objects.select_related("channel", "channel__owner", "category", "video_live__live").annotate(like_count=like_count_expression(LikeObjectType.VIDEO))

    def filter_video_queryset(self, filter: FilterOption) -> QuerySet[Video]:
        qs = Video.objects.all()
        if filter.is_published:
            qs = qs.filter(encode_status__in=[EncodeStatus.UPGRADING, EncodeStatus.DONE])
        if filter.is_published and not is_live_enabled():
            qs = qs.exclude(type=VideoType.LIVE)
        if filter.type is not None:
            qs = qs.filter(type=filter.type)
        if filter.encode_status is not None:
            qs = qs.filter(encode_status=filter.encode_status)
        return qs

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = get_ids_queryset(self.filter_video_queryset(filter), filter, sort, page)
        if filter.type == VideoType.LIVE and filter.is_published:
            rank = Case(
                When(video_live__live__ended_at__isnull=True, video_live__live__started_at__isnull=False, then=0),
                When(video_live__live__ended_at__isnull=True, then=1),
                default=2,
            )
            qs = page_queryset(filter_queryset(self.filter_video_queryset(filter), filter).order_by(rank, "-id"), page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[VideoData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        hashtags = get_hashtags(MediaType.VIDEO, ids)
        return Result.ok([convert_data(obj, hashtags[obj.id]) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[VideoData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        with transaction.atomic():
            new_ids = get_save_new_ids(models, VIDEO_FIELDS)
            save_hashtags(MediaType.VIDEO, [(model.pk, obj.hashtags) for obj, model in zip(objs, models)])

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        with transaction.atomic():
            delete_hashtags(MediaType.VIDEO, ids)
            Video.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        qs = filter_queryset(self.filter_video_queryset(filter), filter)
        return Result.ok(qs.count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Video.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Video.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)

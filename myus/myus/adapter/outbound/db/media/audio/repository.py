from django.db import transaction
from django.db.models import F
from django.db.models.query import QuerySet
from myus.db.models.media import Audio, Hires
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.audio.validation import validate
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import EncodeStatus, MediaType
from ._convert import convert_data, marshal_data, marshal_hires_data
from ..common import delete_hashtags, filter_queryset, get_hashtags, get_ids_queryset, is_media_liked, like_count_expression, save_hashtags, toggle_media_like
from ...common import get_save_new_ids, sort_ids


AUDIO_FIELDS = ["channel_id", "category_id", "title", "content", "lyric", "image", "audio", "gain", "encode_status", "is_limited", "is_published", "published_at", "updated_at"]
HIRES_FIELDS = ["audio_id", "file", "sample_rate", "bit_depth"]


class AudioRepository(AudioInterface):
    def queryset(self) -> QuerySet[Audio]:
        return Audio.objects.select_related("channel", "channel__owner", "category", "hires").annotate(like_count=like_count_expression(MediaType.AUDIO))

    def filter_audio_queryset(self, filter: FilterOption) -> QuerySet[Audio]:
        qs = Audio.objects.all()
        if filter.is_published:
            qs = qs.filter(encode_status=EncodeStatus.DONE)
        if filter.encode_status is not None:
            qs = qs.filter(encode_status=filter.encode_status)
        return qs

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = get_ids_queryset(self.filter_audio_queryset(filter), filter, sort, page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AudioData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        hashtags = get_hashtags(MediaType.AUDIO, ids)
        return Result.ok([convert_data(obj, hashtags[obj.id]) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AudioData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        with transaction.atomic():
            new_ids = get_save_new_ids(models, AUDIO_FIELDS)
            save_hashtags(MediaType.AUDIO, [(model.pk, obj.hashtags) for obj, model in zip(objs, models)])
            for obj, model in zip(objs, models):
                save_hires(model.pk, obj.hires)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        with transaction.atomic():
            delete_hashtags(MediaType.AUDIO, ids)
            Audio.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def is_liked(self, media_id: int, user_id: int) -> Result[bool, FatalError]:
        return Result.ok(is_media_liked(MediaType.AUDIO, media_id, user_id))

    @Result.shield_exception()
    def save_like(self, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
        return Result.ok(toggle_media_like(MediaType.AUDIO, media_id, user_id))

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        qs = filter_queryset(self.filter_audio_queryset(filter), filter)
        return Result.ok(qs.count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Audio.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Audio.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)


def save_hires(audio_id: int, hires: HiresData | None) -> None:
    if hires is None:
        Hires.objects.filter(audio_id=audio_id).delete()
        return

    get_save_new_ids([marshal_hires_data(hires, audio_id)], HIRES_FIELDS)

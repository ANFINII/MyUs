from django.db import transaction
from django.db.models import Prefetch, F
from django.db.models.query import QuerySet
from myus.db.models.media import Picture, PictureImage
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.media.picture.validation import validate
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from ._convert import convert_data, marshal_data, marshal_image_data
from ..common import delete_hashtags, filter_queryset, get_hashtags, get_ids_queryset, is_media_liked, like_count_expression, save_hashtags, toggle_media_like
from ...common import get_save_new_ids, sort_ids


PICTURE_FIELDS = ["channel_id", "category_id", "title", "content", "image", "is_commercial", "is_limited", "is_published", "published_at", "updated_at"]
PICTURE_IMAGE_FIELDS = ["sequence"]


class PictureRepository(PictureInterface):
    def queryset(self) -> QuerySet[Picture]:
        images_prefetch = Prefetch("images", queryset=PictureImage.objects.order_by("sequence"))
        return Picture.objects.select_related("channel", "channel__owner", "category").prefetch_related(images_prefetch).annotate(like_count=like_count_expression(MediaType.PICTURE))

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = get_ids_queryset(Picture.objects.all(), filter, sort, page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[PictureData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        hashtags = get_hashtags(MediaType.PICTURE, ids)
        return Result.ok([convert_data(obj, hashtags[obj.id]) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[PictureData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]

        with transaction.atomic():
            new_ids = get_save_new_ids(models, PICTURE_FIELDS)
            save_hashtags(MediaType.PICTURE, [(model.pk, obj.hashtags) for obj, model in zip(objs, models)])
            for obj, model in zip(objs, models):
                save_images(model.id, obj.images)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        with transaction.atomic():
            delete_hashtags(MediaType.PICTURE, ids)
            Picture.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def is_liked(self, media_id: int, user_id: int) -> Result[bool, FatalError]:
        return Result.ok(is_media_liked(MediaType.PICTURE, media_id, user_id))

    @Result.shield_exception()
    def save_like(self, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
        return Result.ok(toggle_media_like(MediaType.PICTURE, media_id, user_id))

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        qs = filter_queryset(Picture.objects.all(), filter)
        return Result.ok(qs.count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Picture.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Picture.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)


def save_images(picture_id: int, images: list[PictureImageData]) -> None:
    kept_ids = [i.id for i in images if i.id != 0]
    PictureImage.objects.filter(picture_id=picture_id).exclude(id__in=kept_ids).delete()
    PictureImage.objects.filter(picture_id=picture_id).update(sequence=-F("sequence") - 1)

    models = [marshal_image_data(image, picture_id, seq) for seq, image in enumerate(images)]
    get_save_new_ids([m for m in models if m.id is not None], PICTURE_IMAGE_FIELDS)
    PictureImage.objects.bulk_create([m for m in models if m.id is None])

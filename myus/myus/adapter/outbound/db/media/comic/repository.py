from django.db import transaction
from django.db.models import Prefetch, F
from django.db.models.query import QuerySet
from myus.db.models.media import Comic, ComicPage
from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.comic.validation import validate
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from ._convert import convert_data, marshal_data
from ..common import delete_hashtags, filter_queryset, get_hashtags, get_ids_queryset, is_media_liked, like_count_expression, save_hashtags, toggle_media_like
from ...common import get_save_new_ids, sort_ids


COMIC_FIELDS = ["channel_id", "category_id", "title", "content", "image", "free_pages", "is_limited", "is_published", "published_at", "updated_at"]


class ComicRepository(ComicInterface):
    def queryset(self) -> QuerySet[Comic]:
        pages_prefetch = Prefetch("comic", queryset=ComicPage.objects.order_by("sequence"))
        return Comic.objects.select_related("channel", "channel__owner", "category").prefetch_related(pages_prefetch).annotate(like_count=like_count_expression(MediaType.COMIC))

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = get_ids_queryset(Comic.objects.all(), filter, sort, page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[ComicData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        hashtags = get_hashtags(MediaType.COMIC, ids)
        return Result.ok([convert_data(obj, hashtags[obj.id]) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[ComicData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]

        with transaction.atomic():
            new_ids = get_save_new_ids(models, COMIC_FIELDS)
            save_hashtags(MediaType.COMIC, [(model.pk, obj.hashtags) for obj, model in zip(objs, models)])
            new_id_set = set(new_ids)
            ComicPage.objects.bulk_create([
                ComicPage(comic_id=model.id, image=page_path, sequence=seq)
                for obj, model in zip(objs, models)
                if model.id in new_id_set
                for seq, page_path in enumerate(obj.pages)
            ])
            for obj, model in zip(objs, models):
                if model.id not in new_id_set:
                    save_pages(model.id, obj.pages)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        with transaction.atomic():
            delete_hashtags(MediaType.COMIC, ids)
            Comic.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def is_liked(self, media_id: int, user_id: int) -> Result[bool, FatalError]:
        return Result.ok(is_media_liked(MediaType.COMIC, media_id, user_id))

    @Result.shield_exception()
    def save_like(self, media_id: int, user_id: int) -> Result[tuple[bool, int], FatalError]:
        return Result.ok(toggle_media_like(MediaType.COMIC, media_id, user_id))

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        qs = filter_queryset(Comic.objects.all(), filter)
        return Result.ok(qs.count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Comic.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Comic.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)


def save_pages(comic_id: int, pages: list[str]) -> None:
    current = {p.image.name: p for p in ComicPage.objects.filter(comic_id=comic_id)}
    ComicPage.objects.filter(comic_id=comic_id).exclude(image__in=pages).delete()

    kept = [(seq, current[path]) for seq, path in enumerate(pages) if path in current]
    for index, (_, page) in enumerate(kept):
        page.sequence = -(index + 1)
    ComicPage.objects.bulk_update([page for _, page in kept], ["sequence"])

    for seq, page in kept:
        page.sequence = seq
    ComicPage.objects.bulk_update([page for _, page in kept], ["sequence"])

    ComicPage.objects.bulk_create([ComicPage(comic_id=comic_id, image=path, sequence=seq) for seq, path in enumerate(pages) if path not in current])

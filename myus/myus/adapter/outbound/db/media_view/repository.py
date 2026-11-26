from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.common import MediaView
from myus.domain.media_view.data import MediaViewData
from myus.domain.media_view.interface import FilterOption, MediaViewInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


MEDIA_VIEW_FIELDS = ["media_type", "category_id", "region", "created_at"]


class MediaViewRepository(MediaViewInterface):
    def queryset(self) -> QuerySet[MediaView]:
        return MediaView.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.media_type is not None:
            q_list.append(Q(media_type=filter.media_type.value))
        if filter.created_from is not None:
            q_list.append(Q(created__gte=filter.created_from))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = MediaView.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[MediaViewData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[MediaViewData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, MEDIA_VIEW_FIELDS)

        return Result.ok(new_ids)

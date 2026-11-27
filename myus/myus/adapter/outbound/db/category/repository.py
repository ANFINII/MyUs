from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.master import Category
from myus.domain.category.data import CategoryData
from myus.domain.category.interface import CategoryInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from ._convert import convert_data, get_media_model
from ..common import page_queryset, sort_ids


class CategoryRepository(CategoryInterface):
    def queryset(self) -> QuerySet[Category]:
        return Category.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if len(filter.ulids) > 0:
            q_list.append(Q(ulid__in=filter.ulids))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Category.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[CategoryData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, media_type: MediaType, media_id: int, objs: list[CategoryData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            category_ids: list[int] = []
        else:
            ulids = [o.ulid for o in objs if o.ulid]
            existing_map = {c.ulid: c.id for c in Category.objects.filter(ulid__in=ulids)}
            category_ids = [existing_map[o.ulid] for o in objs if o.ulid in existing_map]

        model_class = get_media_model(media_type)
        if len(category_ids) > 0:
            model_class.objects.filter(id=media_id).update(category_id=category_ids[0])

        return Result.ok(category_ids)

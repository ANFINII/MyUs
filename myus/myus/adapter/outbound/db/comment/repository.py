from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import Comment
from myus.domain.comment.data import CommentData
from myus.domain.comment.interface import CommentInterface, FilterOption, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.like import LikeObjectType
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, like_count_expression, page_queryset, sort_ids


COMMENT_FIELDS = ["author_id", "parent_id", "type_no", "type_name", "object_id", "text", "pinned_at", "deleted_at", "updated_at"]


class CommentRepository(CommentInterface):
    def queryset(self) -> QuerySet[Comment]:
        return Comment.objects.annotate(like_count=like_count_expression(LikeObjectType.COMMENT))

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if filter.type_no is not None:
            q_list.append(Q(type_no=filter.type_no))
        if filter.object_id:
            q_list.append(Q(object_id=filter.object_id))
        if filter.object_ids:
            q_list.append(Q(object_id__in=filter.object_ids))
        if filter.user_id:
            q_list.append(Q(author_id=filter.user_id))
        if filter.is_parent is not None:
            q_list.append(Q(parent__isnull=filter.is_parent))
        if filter.is_pinned is not None:
            q_list.append(Q(pinned_at__isnull=not filter.is_pinned))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Comment.objects.filter(deleted_at__isnull=True, *q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[CommentData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[CommentData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, COMMENT_FIELDS)

        return Result.ok(new_ids)

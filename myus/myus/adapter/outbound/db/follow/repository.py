from typing import assert_never
from django.db.models import Exists, OuterRef, Q
from django.db.models.query import QuerySet
from myus.db.models.user import Follow
from myus.domain.follow.data import FollowData
from myus.domain.follow.interface import FilterOption, FollowInterface, PageOption, SortOption, SortType
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ..common import get_save_new_ids, page_queryset, sort_ids


FOLLOW_FIELDS = ["follower_id", "followee_id", "is_active"]


def target_name(filter: FilterOption) -> str:
    return "followee" if filter.follower_id else "follower"


def sort_field_name(filter: FilterOption, sort_type: SortType) -> str:
    match sort_type:
        case SortType.CREATED_AT:
            return "created_at"
        case SortType.FOLLOWER_COUNT:
            return f"{target_name(filter)}__mypage__follower_count"
        case _:
            assert_never(sort_type)


def filter_queryset(filter: FilterOption) -> QuerySet[Follow]:
    q_list: list[Q] = []
    if filter.follower_id:
        q_list.append(Q(follower_id=filter.follower_id))
    if filter.followee_id:
        q_list.append(Q(followee_id=filter.followee_id))
    if filter.is_active is not None:
        q_list.append(Q(is_active=filter.is_active))
    if filter.is_mutual:
        q_list.append(Q(Exists(Follow.objects.filter(follower_id=OuterRef("followee_id"), followee_id=OuterRef("follower_id"), is_active=True))))
    if filter.search:
        q_list.append(Q(**{f"{target_name(filter)}__nickname__icontains": filter.search}))
    return Follow.objects.filter(*q_list)


class FollowRepository(FollowInterface):
    def queryset(self) -> QuerySet[Follow]:
        return Follow.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        field_name = sort_field_name(filter, sort.sort_type)
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = filter_queryset(filter).order_by(order_by_key, "-id")
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[FollowData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[FollowData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, FOLLOW_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        return Result.ok(filter_queryset(filter).count())

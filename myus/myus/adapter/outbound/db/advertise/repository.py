from django.db.models import F, Q
from django.db.models.query import QuerySet
from myus.db.models.advertise import Advertise
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption, PageOption, SortOption
from myus.domain.advertise.validation import validate
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat
from ._convert import convert_data, marshal_data
from ..common import filter_ban_visible, get_save_new_ids, page_queryset, sort_ids


AD_FIELDS = ["author_id", "transaction_id", "title", "url", "content", "image", "video", "type", "status", "format", "gender", "weeks", "price", "currency", "regions", "ages", "ends_on", "deleted_at", "is_published", "updated_at"]


def _filter_q_list(filter: FilterOption) -> list[Q]:
    q_list: list[Q] = [Q(deleted_at__isnull=True)]
    if filter.ulid:
        q_list.append(Q(ulid=filter.ulid))
    if len(filter.ulids) > 0:
        q_list.append(Q(ulid__in=filter.ulids))
    if filter.is_published is not None:
        q_list.append(Q(is_published=filter.is_published))
    if filter.is_published:
        q_list.append(filter_ban_visible("author"))
    if filter.owner_id:
        q_list.append(Q(author_id=filter.owner_id))
    if filter.search:
        q_list.append(Q(title__icontains=filter.search))
    if filter.advertise_type is not None:
        q_list.append(Q(type=filter.advertise_type))
    if filter.status is not None:
        q_list.append(Q(status=filter.status))
    if filter.ends_on is not None:
        is_budget = Q(type=AdType.ALL, format=AdFormat.VIDEO)
        q_list.append(is_budget & Q(price__gt=F("play_amount") + F("click_amount")) | ~is_budget & (Q(ends_on__isnull=True) | Q(ends_on__gte=filter.ends_on)))
    return q_list


class AdvertiseRepository(AdvertiseInterface):
    def queryset(self) -> QuerySet[Advertise]:
        return Advertise.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = Advertise.objects.filter(*_filter_q_list(filter))
        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = qs.order_by(order_by_key)
        qs = page_queryset(qs, page)
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[AdvertiseData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[AdvertiseData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, AD_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        Advertise.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def count(self, filter: FilterOption) -> Result[int, FatalError]:
        return Result.ok(Advertise.objects.filter(*_filter_q_list(filter)).count())

    @Result.shield_exception()
    def save_view_count(self, media_id: int) -> Result[int, FatalError]:
        Advertise.objects.filter(id=media_id).update(view_count=F("view_count") + 1)
        view_count = Advertise.objects.filter(id=media_id).values_list("view_count", flat=True).first()
        return Result.ok(view_count if view_count is not None else 0)

    @Result.shield_exception()
    def save_impression(self, media_id: int) -> Result[int, FatalError]:
        Advertise.objects.filter(id=media_id).update(impression=F("impression") + 1)
        impression = Advertise.objects.filter(id=media_id).values_list("impression", flat=True).first()
        return Result.ok(impression if impression is not None else 0)

    @Result.shield_exception()
    def save_amount(self, obj: AdvertiseData, play_amount: int, click_amount: int) -> Result[bool, FatalError]:
        qs = Advertise.objects.filter(id=obj.id, status=AdStatus.ACTIVE, play_amount=obj.play_amount, click_amount=obj.click_amount)
        count = qs.update(play_amount=play_amount, click_amount=click_amount)
        return Result.ok(count > 0)

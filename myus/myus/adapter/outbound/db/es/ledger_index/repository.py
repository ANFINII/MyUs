from django.db.models import Q
from myus.db.models.es import EsLedgerEntryIndex
from myus.domain.es.ledger_index.data import LedgerEntryIndexData
from myus.domain.es.ledger_index.interface import FilterOption, LedgerEntryIndexInterface, PageOption, SortOption
from myus.domain.es.ledger_index.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import page_queryset, sort_ids


class LedgerEntryIndexRepository(LedgerEntryIndexInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if len(filter.idempotency_keys) > 0:
            q_list.append(Q(idempotency_key__in=filter.idempotency_keys))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = EsLedgerEntryIndex.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[LedgerEntryIndexData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(EsLedgerEntryIndex.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[LedgerEntryIndexData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = EsLedgerEntryIndex.objects.bulk_create([marshal_data(o) for o in objs])
        return Result.ok([m.pk for m in models])

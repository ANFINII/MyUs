from django.db.models import Q
from myus.db.models.payment import PaymentLedgerEntry
from myus.domain.payment.ledger.data import LedgerEntryData
from myus.domain.payment.ledger.interface import FilterOption, PageOption, SortOption, LedgerEntryInterface
from myus.domain.payment.ledger.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ...common import get_save_new_ids, page_queryset, sort_ids


LEDGER_ENTRY_FIELDS = ["payout_id"]


class LedgerEntryRepository(LedgerEntryInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.transaction_id != 0:
            q_list.append(Q(transaction_id=filter.transaction_id))
        if filter.seller_id != 0:
            q_list.append(Q(transaction__seller_id=filter.seller_id))
        if len(filter.external_ids) > 0:
            q_list.append(Q(external_id__in=filter.external_ids))
        if len(filter.entry_types) > 0:
            q_list.append(Q(entry_type__in=filter.entry_types))
        if filter.occurred_from is not None:
            q_list.append(Q(occurred_at__gte=filter.occurred_from))
        if filter.occurred_to is not None:
            q_list.append(Q(occurred_at__lt=filter.occurred_to))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = PaymentLedgerEntry.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[LedgerEntryData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(PaymentLedgerEntry.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[LedgerEntryData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, LEDGER_ENTRY_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        PaymentLedgerEntry.objects.filter(id__in=ids).delete()
        return Result.ok(None)

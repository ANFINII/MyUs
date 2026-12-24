from datetime import datetime, timezone
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.event.interface import PaymentEventInterface
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.payout.interface import PayoutInterface
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.injectors.container import injector
from myus.utils.common.result import CommandError, FatalError, Result
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider
from myus.utils.functions.transaction import atomic_result
from .convert import save_closed_ledger_data, save_ledger_projection_data
from .dto import LedgerRowDTO


@Result.shield_exception()
def export_ledger(start: datetime, end: datetime) -> Result[list[LedgerRowDTO], FatalError]:
    repo = injector.get(LedgerEntryInterface)
    ids_ret = repo.get_ids(LedgerEntryFilterOption(occurred_from=start, occurred_to=end), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    entries_ret = repo.bulk_get(ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    transaction_repo = injector.get(TransactionInterface)
    transactions_ret = transaction_repo.bulk_get(list({e.transaction_id for e in entries if e.transaction_id != 0}))
    if transactions_ret.is_err:
        return Result.err(transactions_ret.err_value)

    transactions = transactions_ret.ok_value
    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get(list({t.payment_customer_id for t in transactions}))
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    payout_repo = injector.get(PayoutInterface)
    payouts_ret = payout_repo.bulk_get(list({e.payout_id for e in entries if e.payout_id != 0}))
    if payouts_ret.is_err:
        return Result.err(payouts_ret.err_value)

    payouts = payouts_ret.ok_value
    event_repo = injector.get(PaymentEventInterface)
    events_ret = event_repo.bulk_get(list({e.event_id for e in entries if e.transaction_id == 0}))
    if events_ret.is_err:
        return Result.err(events_ret.err_value)

    events = events_ret.ok_value
    event_map = {e.id: e for e in events}
    transaction_map = {t.id: t for t in transactions}
    customer_map = {c.id: c for c in customers}
    payout_map = {p.id: p for p in payouts}
    rows: list[LedgerRowDTO] = []
    for entry in entries:
        transaction = transaction_map.get(entry.transaction_id)
        payout = payout_map.get(entry.payout_id)
        rows.append(LedgerRowDTO(
            transaction_external_id=transaction.external_id if transaction is not None else event_map[entry.event_id].external_id,
            payout_external_id=payout.external_id if payout is not None else "",
            provider=customer_map[transaction.payment_customer_id].provider if transaction is not None else event_map[entry.event_id].provider,
            entry_type=entry.entry_type,
            amount=entry.amount,
            tax_amount=entry.tax_amount,
            currency=transaction.currency if transaction is not None else Currency.JPY,
            receipt_number=transaction.receipt_number if transaction is not None else "",
            occurred_at=entry.occurred_at,
            payout_arrives_at=payout.arrives_at if payout is not None else None,
        ))

    return Result.ok(rows)


@Result.shield_exception()
def close_ledger(provider: PaymentProvider, fiscal_year: int) -> Result[None, CommandError]:
    return atomic_result(lambda: save_closed_ledger_data(provider, fiscal_year, datetime.now(timezone.utc)))


@Result.shield_exception()
def reproject_ledgers() -> Result[int, CommandError]:
    return atomic_result(lambda: save_ledger_projection_data())

from dataclasses import replace
from datetime import datetime
from typing import assert_never
from django.utils.timezone import localdate
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.ledger_index.data import LedgerEntryIndexData
from myus.domain.es.ledger_index.interface import FilterOption as LedgerEntryIndexFilterOption, LedgerEntryIndexInterface, PageOption as LedgerEntryIndexPageOption, SortOption as LedgerEntryIndexSortOption
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption as ProjectionProgressFilterOption, PageOption as ProjectionProgressPageOption, ProjectionProgressInterface, SortOption as ProjectionProgressSortOption
from myus.domain.payment.event.interface import FilterOption as PaymentEventFilterOption, PageOption as PaymentEventPageOption, SortOption as PaymentEventSortOption, PaymentEventInterface
from myus.domain.payment.ledger.apply import replay
from myus.domain.payment.ledger.data import LedgerEntryData
from myus.domain.payment.ledger.decide import close, link_payout, record
from myus.domain.payment.ledger.event import LEDGER_AGGREGATE_TYPE, LedgerClosed, LedgerEntryRecorded, LedgerPayoutLinked, ledger_aggregate_id, ledger_entry_key
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, HistoryError, Result
from myus.utils.enum.es import ProjectorName
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider
from ..payout.convert import get_payout_data
from ..transaction.convert import get_transaction_data
from ...es.convert import handle_command


@Result.shield_exception()
def save_recorded_ledger_data(provider: PaymentProvider, entries: list[LedgerEntryRecorded], occurred_at: datetime) -> Result[None, CommandError]:
    entry_map: dict[int, list[LedgerEntryRecorded]] = {}
    for entry in entries:
        entry_map.setdefault(localdate(entry.occurred_at).year, []).append(entry)

    repo = injector.get(EventStoreInterface)
    index_repo = injector.get(LedgerEntryIndexInterface)
    for fiscal_year, group in entry_map.items():
        aggregate_id = ledger_aggregate_id(provider, fiscal_year)
        command_ret = handle_command(repo, LEDGER_AGGREGATE_TYPE, aggregate_id, replay, lambda state: record(state, group), occurred_at)
        if command_ret.is_err:
            return Result.err(command_ret.err_value)

        envelopes = command_ret.ok_value
        indexes = [LedgerEntryIndexData(id=0, ledger_id=aggregate_id, idempotency_key=ledger_entry_key(e.event.external_id, e.event.entry_type)) for e in envelopes if isinstance(e.event, LedgerEntryRecorded)]
        index_ret = index_repo.bulk_save(indexes)
        if index_ret.is_err:
            return Result.err(index_ret.err_value)

        project_ret = project_ledger_data(provider, aggregate_id)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_linked_ledger_data(provider: PaymentProvider, payout_external_id: str, external_ids: list[str], occurred_at: datetime) -> Result[None, CommandError]:
    index_repo = injector.get(LedgerEntryIndexInterface)
    keys = [ledger_entry_key(external_id, entry_type) for external_id in external_ids for entry_type in LedgerEntryType]
    ids_ret = index_repo.get_ids(LedgerEntryIndexFilterOption(idempotency_keys=keys), LedgerEntryIndexSortOption(), LedgerEntryIndexPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    indexes_ret = index_repo.bulk_get(ids)
    if indexes_ret.is_err:
        return Result.err(indexes_ret.err_value)

    indexes = indexes_ret.ok_value
    repo = injector.get(EventStoreInterface)
    for aggregate_id in dict.fromkeys(i.ledger_id for i in indexes):
        command_ret = handle_command(repo, LEDGER_AGGREGATE_TYPE, aggregate_id, replay, lambda state: link_payout(state, payout_external_id, external_ids), occurred_at)
        if command_ret.is_err:
            return Result.err(command_ret.err_value)

        project_ret = project_ledger_data(provider, aggregate_id)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_closed_ledger_data(provider: PaymentProvider, fiscal_year: int, occurred_at: datetime) -> Result[None, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = ledger_aggregate_id(provider, fiscal_year)
    command_ret = handle_command(repo, LEDGER_AGGREGATE_TYPE, aggregate_id, replay, close, occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    project_ret = project_ledger_data(provider, aggregate_id)
    if project_ret.is_err:
        return Result.err(project_ret.err_value)

    log.info("closed", aggregate_id=aggregate_id)
    return Result.ok(None)


@Result.shield_exception()
def project_ledger_data(provider: PaymentProvider, aggregate_id: str) -> Result[None, HistoryError]:
    repo = injector.get(ProjectionProgressInterface)
    filter = ProjectionProgressFilterOption(projector=ProjectorName.LEDGER, aggregate_type=LEDGER_AGGREGATE_TYPE, aggregate_id=aggregate_id)
    ids_ret = repo.get_ids(filter, ProjectionProgressSortOption(), ProjectionProgressPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    progresses_ret = repo.bulk_get(ids)
    if progresses_ret.is_err:
        return Result.err(progresses_ret.err_value)

    progresses = progresses_ret.ok_value
    progress = progresses[0] if len(progresses) > 0 else None
    event_repo = injector.get(EventStoreInterface)
    load_ret = event_repo.load(LEDGER_AGGREGATE_TYPE, aggregate_id, progress.last_applied_seq if progress is not None else 0)
    if load_ret.is_err:
        return Result.err(load_ret.err_value)

    envelopes = load_ret.ok_value
    if len(envelopes) == 0:
        return Result.ok(None)

    for envelope in envelopes:
        match envelope.event:
            case LedgerEntryRecorded() as entry:
                save_ret = save_ledger_entry_data(provider, entry)
            case LedgerPayoutLinked() as linked:
                save_ret = save_ledger_payout_data(provider, linked)
            case LedgerClosed():
                continue
            case _:
                assert_never(envelope.event)

        if save_ret.is_err:
            return Result.err(save_ret.err_value)

    new_progress = ProjectionProgressData(
        id=progress.id if progress is not None else 0,
        aggregate_type=LEDGER_AGGREGATE_TYPE,
        aggregate_id=aggregate_id,
        projector=ProjectorName.LEDGER,
        last_applied_seq=envelopes[-1].seq,
    )
    progress_ret = repo.bulk_save([new_progress])
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    log.info("projected", aggregate_id=aggregate_id, count=len(envelopes))
    return Result.ok(None)


@Result.shield_exception()
def save_ledger_entry_data(provider: PaymentProvider, entry: LedgerEntryRecorded) -> Result[None, FatalError]:
    transaction_ret = get_transaction_data(provider, entry.transaction_external_id)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    transaction = transaction_ret.ok_value
    if transaction is None:
        return Result.err(FatalError(f"Ledger transaction not found external_id={entry.transaction_external_id}"))

    event_repo = injector.get(PaymentEventInterface)
    event_ids_ret = event_repo.get_ids(PaymentEventFilterOption(provider=provider.value, event_id=entry.event_id), PaymentEventSortOption(), PaymentEventPageOption(limit=1))
    if event_ids_ret.is_err:
        return Result.err(event_ids_ret.err_value)

    event_ids = event_ids_ret.ok_value
    if len(event_ids) == 0:
        return Result.err(FatalError(f"Ledger payment event not found event_id={entry.event_id}"))

    data = LedgerEntryData(
        id=0,
        transaction_id=transaction.id,
        payout_id=0,
        event_id=event_ids[0],
        external_id=entry.external_id,
        entry_type=entry.entry_type,
        amount=entry.amount,
        tax_amount=entry.tax_amount,
        occurred_at=entry.occurred_at,
    )
    repo = injector.get(LedgerEntryInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_ledger_payout_data(provider: PaymentProvider, linked: LedgerPayoutLinked) -> Result[None, FatalError]:
    payout_ret = get_payout_data(provider, linked.payout_external_id)
    if payout_ret.is_err:
        return Result.err(payout_ret.err_value)

    payout = payout_ret.ok_value
    if payout is None:
        return Result.err(FatalError(f"Ledger payout not found external_id={linked.payout_external_id}"))

    repo = injector.get(LedgerEntryInterface)
    ids_ret = repo.get_ids(LedgerEntryFilterOption(external_ids=linked.external_ids), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    save_ret = repo.bulk_save([replace(obj, payout_id=payout.id) for obj in objs])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_ledger_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_ledger_projection_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(EventStoreInterface)
    aggregate_ids_ret = repo.get_aggregate_ids(LEDGER_AGGREGATE_TYPE)
    if aggregate_ids_ret.is_err:
        return Result.err(aggregate_ids_ret.err_value)

    aggregate_ids = aggregate_ids_ret.ok_value
    for aggregate_id in aggregate_ids:
        provider = PaymentProvider(aggregate_id.split(":")[0])
        project_ret = project_ledger_data(provider, aggregate_id)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    log.info("reprojected", projector=ProjectorName.LEDGER.value, count=len(aggregate_ids))
    return Result.ok(len(aggregate_ids))


@Result.shield_exception()
def delete_ledger_projection_data() -> Result[None, FatalError]:
    repo = injector.get(LedgerEntryInterface)
    ids_ret = repo.get_ids(LedgerEntryFilterOption(), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    progress_repo = injector.get(ProjectionProgressInterface)
    progress_ids_ret = progress_repo.get_ids(ProjectionProgressFilterOption(projector=ProjectorName.LEDGER), ProjectionProgressSortOption(), ProjectionProgressPageOption())
    if progress_ids_ret.is_err:
        return Result.err(progress_ids_ret.err_value)

    progress_ids = progress_ids_ret.ok_value
    progress_ret = progress_repo.bulk_delete(progress_ids)
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)

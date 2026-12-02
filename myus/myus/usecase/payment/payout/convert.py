from datetime import datetime
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption as ProjectionProgressFilterOption, PageOption as ProjectionProgressPageOption, ProjectionProgressInterface, SortOption as ProjectionProgressSortOption
from myus.domain.payment.payout.apply import replay
from myus.domain.payment.payout.data import PayoutData
from myus.domain.payment.payout.decide import accept_provider_state
from myus.domain.payment.payout.event import PAYOUT_AGGREGATE_TYPE, payout_aggregate_id
from myus.domain.payment.payout.interface import FilterOption as PayoutFilterOption, PageOption as PayoutPageOption, SortOption as PayoutSortOption, PayoutInterface
from myus.domain.payment.payout.state import PayoutDetail, PayoutState
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, HistoryError, Result
from myus.utils.enum.es import ProjectorName
from myus.utils.enum.payment import PaymentProvider, PayoutStatus
from ...es.convert import handle_command


@Result.shield_exception()
def get_payout_data(provider: PaymentProvider, external_id: str) -> Result[PayoutData | None, FatalError]:
    repo = injector.get(PayoutInterface)
    ids_ret = repo.get_ids(PayoutFilterOption(provider=provider.value, external_id=external_id), PayoutSortOption(), PayoutPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(None)

    return Result.ok(objs[0])


@Result.shield_exception()
def get_payout_state_data(aggregate_id: str) -> Result[PayoutState, HistoryError]:
    repo = injector.get(EventStoreInterface)
    load_ret = repo.load(PAYOUT_AGGREGATE_TYPE, aggregate_id, 0)
    if load_ret.is_err:
        return Result.err(load_ret.err_value)

    history = load_ret.ok_value
    state_ret = replay(history)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    if state is None:
        return Result.err(FatalError(f"Payout aggregate not found aggregate_id={aggregate_id}"))

    return Result.ok(state)


@Result.shield_exception()
def save_provider_payout_data(status: PayoutStatus, detail: PayoutDetail, occurred_at: datetime) -> Result[PayoutData, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = payout_aggregate_id(detail.provider, detail.external_id)
    command_ret = handle_command(repo, PAYOUT_AGGREGATE_TYPE, aggregate_id, replay, lambda state: accept_provider_state(state, status, detail, occurred_at), occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    state_ret = get_payout_state_data(aggregate_id)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    project_ret = project_payout_data(state)
    if project_ret.is_err:
        return Result.err(project_ret.err_value)

    obj_ret = get_payout_data(detail.provider, detail.external_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(FatalError(f"Payout projection not found aggregate_id={aggregate_id}"))

    return Result.ok(obj)


@Result.shield_exception()
def project_payout_data(state: PayoutState) -> Result[None, FatalError]:
    aggregate_id = payout_aggregate_id(state.detail.provider, state.detail.external_id)
    repo = injector.get(ProjectionProgressInterface)
    filter = ProjectionProgressFilterOption(projector=ProjectorName.PAYOUT, aggregate_type=PAYOUT_AGGREGATE_TYPE, aggregate_id=aggregate_id)
    ids_ret = repo.get_ids(filter, ProjectionProgressSortOption(), ProjectionProgressPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    progresses_ret = repo.bulk_get(ids)
    if progresses_ret.is_err:
        return Result.err(progresses_ret.err_value)

    progresses = progresses_ret.ok_value
    progress = progresses[0] if len(progresses) > 0 else None
    if progress is not None and state.seq <= progress.last_applied_seq:
        return Result.ok(None)

    save_ret = save_payout_data(state)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_progress = ProjectionProgressData(
        id=progress.id if progress is not None else 0,
        aggregate_type=PAYOUT_AGGREGATE_TYPE,
        aggregate_id=aggregate_id,
        projector=ProjectorName.PAYOUT,
        last_applied_seq=state.seq,
    )
    progress_ret = repo.bulk_save([new_progress])
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_payout_data(state: PayoutState) -> Result[None, FatalError]:
    detail = state.detail
    obj_ret = get_payout_data(detail.provider, detail.external_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    data = PayoutData(
        id=obj.id if obj is not None else 0,
        external_id=detail.external_id,
        provider=detail.provider,
        status=state.status,
        currency=detail.currency,
        amount=detail.amount,
        arrives_at=detail.arrives_at,
        last_event_at=state.last_occurred_at,
    )
    repo = injector.get(PayoutInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    log.info("projected", external_id=detail.external_id, status=state.status.value)
    return Result.ok(None)


@Result.shield_exception()
def save_payout_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_payout_progress_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(EventStoreInterface)
    aggregate_ids_ret = repo.get_aggregate_ids(PAYOUT_AGGREGATE_TYPE)
    if aggregate_ids_ret.is_err:
        return Result.err(aggregate_ids_ret.err_value)

    aggregate_ids = aggregate_ids_ret.ok_value
    for aggregate_id in aggregate_ids:
        state_ret = get_payout_state_data(aggregate_id)
        if state_ret.is_err:
            return Result.err(state_ret.err_value)

        state = state_ret.ok_value
        project_ret = project_payout_data(state)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    log.info("reprojected", projector=ProjectorName.PAYOUT.value, count=len(aggregate_ids))
    return Result.ok(len(aggregate_ids))


@Result.shield_exception()
def delete_payout_projection_data() -> Result[None, FatalError]:
    repo = injector.get(PayoutInterface)
    ids_ret = repo.get_ids(PayoutFilterOption(), PayoutSortOption(), PayoutPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    progress_ret = delete_payout_progress_data()
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_payout_progress_data() -> Result[None, FatalError]:
    repo = injector.get(ProjectionProgressInterface)
    ids_ret = repo.get_ids(ProjectionProgressFilterOption(projector=ProjectorName.PAYOUT), ProjectionProgressSortOption(), ProjectionProgressPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

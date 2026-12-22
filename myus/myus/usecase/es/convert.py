from collections.abc import Callable
from datetime import datetime
from myus.domain.es.data import EventEnvelopeData
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption, PageOption, ProjectionProgressInterface, SortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, ConflictError, FatalError, HistoryCorruptedError, HistoryError, Result, ValidateError
from myus.utils.enum.es import ProjectorName
from myus.utils.functions.es import new_event_id


COMMAND_RETRY = 3


@Result.shield_exception()
def handle_command[S, E](
    repo: EventStoreInterface,
    aggregate_type: str,
    aggregate_id: str,
    replay: Callable[[list[EventEnvelopeData[E]]], Result[S, HistoryCorruptedError]],
    decide: Callable[[S], Result[list[E], ValidateError]],
    occurred_at: datetime,
) -> Result[list[EventEnvelopeData[E]], CommandError]:
    for _ in range(COMMAND_RETRY):
        load_ret = repo.load(aggregate_type, aggregate_id, 0)
        if load_ret.is_err:
            return Result.err(load_ret.err_value)

        history = load_ret.ok_value
        state_ret = replay(history)
        if state_ret.is_err:
            return Result.err(state_ret.err_value)

        state = state_ret.ok_value
        decide_ret = decide(state)
        if decide_ret.is_err:
            return Result.err(decide_ret.err_value)

        events = decide_ret.ok_value
        if len(events) == 0:
            return Result.ok([])

        last_seq = len(history)
        envelopes = [
            EventEnvelopeData(
                event_id=new_event_id(aggregate_type, aggregate_id, last_seq + i + 1),
                aggregate_type=aggregate_type,
                aggregate_id=aggregate_id,
                seq=last_seq + i + 1,
                occurred_at=occurred_at,
                event=event,
            )
            for i, event in enumerate(events)
        ]
        append_ret = repo.append(envelopes)
        if append_ret.is_ok:
            return Result.ok(envelopes)

        match append_ret.err_value:
            case ConflictError():
                continue
            case FatalError() as error:
                return Result.err(error)

    return Result.err(ConflictError(f"retry exhausted aggregate={aggregate_type}:{aggregate_id}"))


@Result.shield_exception()
def get_progress_data(projector: ProjectorName, aggregate_type: str, aggregate_id: str) -> Result[ProjectionProgressData | None, FatalError]:
    repo = injector.get(ProjectionProgressInterface)
    ids_ret = repo.get_ids(FilterOption(projector=projector, aggregate_type=aggregate_type, aggregate_id=aggregate_id), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def save_progress_data(progress: ProjectionProgressData | None, projector: ProjectorName, aggregate_type: str, aggregate_id: str, seq: int) -> Result[None, FatalError]:
    repo = injector.get(ProjectionProgressInterface)
    new_progress = ProjectionProgressData(
        id=progress.id if progress is not None else 0,
        aggregate_type=aggregate_type,
        aggregate_id=aggregate_id,
        projector=projector,
        last_applied_seq=seq,
    )
    save_ret = repo.bulk_save([new_progress])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_progress_data(projector: ProjectorName) -> Result[None, FatalError]:
    repo = injector.get(ProjectionProgressInterface)
    ids_ret = repo.get_ids(FilterOption(projector=projector), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_projection_data(projector: ProjectorName, aggregate_type: str, project: Callable[[str], Result[None, HistoryError]]) -> Result[int, CommandError]:
    delete_ret = delete_progress_data(projector)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(EventStoreInterface)
    aggregate_ids_ret = repo.get_aggregate_ids(aggregate_type)
    if aggregate_ids_ret.is_err:
        return Result.err(aggregate_ids_ret.err_value)

    aggregate_ids = aggregate_ids_ret.ok_value
    for aggregate_id in aggregate_ids:
        project_ret = project(aggregate_id)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    log.info("reprojected", projector=projector.value, count=len(aggregate_ids))
    return Result.ok(len(aggregate_ids))

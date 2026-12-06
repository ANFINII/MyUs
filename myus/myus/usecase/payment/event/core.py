from dataclasses import replace
from myus.domain.payment.event.data import PaymentEventData
from myus.domain.payment.event.interface import FilterOption as PaymentEventFilterOption, PageOption as PaymentEventPageOption, SortOption as PaymentEventSortOption, PaymentEventInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, Result
from myus.utils.enum.payment import PaymentProvider
from myus.utils.functions.transaction import atomic_result
from myus.domain.payment.provider.data import WebhookVerifyResult
from .convert import PAYMENT_EVENT_MAX_ATTEMPTS, save_payment_event_data, save_processed_payment_event_data, save_failed_payment_event_data, save_payment_projection_data
from ..common import get_payment_repository


@Result.shield_exception()
def verify_webhook(provider: PaymentProvider, payload: bytes, signature: str) -> Result[WebhookVerifyResult, FatalError]:
    repo = get_payment_repository(provider)
    ret = repo.verify_webhook(payload, signature)
    if ret.is_err:
        return Result.err(ret.err_value)

    verification = ret.ok_value
    return Result.ok(verification)


@Result.shield_exception()
def receive_payment_event(event: PaymentEventData) -> Result[bool, FatalError]:
    record_ret = save_payment_event_data(event)
    if record_ret.is_err:
        return Result.err(record_ret.err_value)

    event_id = record_ret.ok_value
    return Result.ok(event_id is not None)


@Result.shield_exception()
def process_payment_events(limit: int) -> Result[int, FatalError]:
    repo = injector.get(PaymentEventInterface)
    filter = PaymentEventFilterOption(is_processed=False, max_attempts=PAYMENT_EVENT_MAX_ATTEMPTS)
    ids_ret = repo.get_ids(filter, PaymentEventSortOption(), PaymentEventPageOption(limit=limit))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    log.info("worker alive", pending=len(ids))
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    processed_count = 0
    for obj in objs:
        process_ret = atomic_result(lambda: save_processed_payment_event_data(obj))
        if process_ret.is_ok:
            processed_count += 1
            continue

        failed_ret = save_failed_payment_event_data(obj, process_ret.err_value.message)
        if failed_ret.is_err:
            return Result.err(failed_ret.err_value)

    return Result.ok(processed_count)


@Result.shield_exception()
def requeue_payment_events() -> Result[int, FatalError]:
    repo = injector.get(PaymentEventInterface)
    ids_ret = repo.get_ids(PaymentEventFilterOption(is_processed=False), PaymentEventSortOption(), PaymentEventPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    save_ret = repo.bulk_save([replace(obj, attempts=0) for obj in objs])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    log.info("requeued", count=len(objs))
    return Result.ok(len(objs))


@Result.shield_exception()
def replay_payment_events() -> Result[int, CommandError]:
    return atomic_result(lambda: save_payment_projection_data())

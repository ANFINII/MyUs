from datetime import datetime
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption as ProjectionProgressFilterOption, PageOption as ProjectionProgressPageOption, ProjectionProgressInterface, SortOption as ProjectionProgressSortOption
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.domain.payment.transaction.apply import replay
from myus.domain.payment.transaction.data import TransactionData
from myus.domain.payment.transaction.decide import capture, refund
from myus.domain.payment.transaction.event import TRANSACTION_AGGREGATE_TYPE, transaction_aggregate_id
from myus.domain.payment.transaction.interface import FilterOption as TransactionFilterOption, PageOption as TransactionPageOption, SortOption as TransactionSortOption, TransactionInterface
from myus.domain.payment.transaction.state import TransactionDetail, TransactionState, convert_status
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, HistoryError, Result
from myus.utils.enum.es import ProjectorName
from myus.utils.enum.payment import PaymentProvider
from ..common import TAX_RATE, save_payment_customer_data
from ..seller.convert import get_product_seller_id_data
from ...es.convert import handle_command
from ...product.convert import get_price_data
from ...user.core import get_user_data


@Result.shield_exception()
def get_transaction_data(provider: PaymentProvider, external_id: str) -> Result[TransactionData | None, FatalError]:
    repo = injector.get(TransactionInterface)
    ids_ret = repo.get_ids(TransactionFilterOption(provider=provider.value, external_id=external_id), TransactionSortOption(), TransactionPageOption(limit=1))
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
def get_transaction_state_data(aggregate_id: str) -> Result[TransactionState, HistoryError]:
    repo = injector.get(EventStoreInterface)
    load_ret = repo.load(TRANSACTION_AGGREGATE_TYPE, aggregate_id, 0)
    if load_ret.is_err:
        return Result.err(load_ret.err_value)

    history = load_ret.ok_value
    state_ret = replay(history)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    if state is None:
        return Result.err(FatalError(f"Transaction aggregate not found aggregate_id={aggregate_id}"))

    return Result.ok(state)


@Result.shield_exception()
def save_captured_transaction_data(detail: TransactionDetail, occurred_at: datetime) -> Result[TransactionData, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = transaction_aggregate_id(detail.provider, detail.external_id)
    command_ret = handle_command(repo, TRANSACTION_AGGREGATE_TYPE, aggregate_id, replay, lambda state: capture(state, detail), occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    obj_ret = save_transaction_state_data(aggregate_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    return Result.ok(obj)


@Result.shield_exception()
def save_refunded_transaction_data(provider: PaymentProvider, external_id: str, occurred_at: datetime) -> Result[TransactionData, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = transaction_aggregate_id(provider, external_id)
    command_ret = handle_command(repo, TRANSACTION_AGGREGATE_TYPE, aggregate_id, replay, refund, occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    obj_ret = save_transaction_state_data(aggregate_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    return Result.ok(obj)


@Result.shield_exception()
def save_transaction_state_data(aggregate_id: str) -> Result[TransactionData, HistoryError]:
    state_ret = get_transaction_state_data(aggregate_id)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    project_ret = project_transaction_data(state)
    if project_ret.is_err:
        return Result.err(project_ret.err_value)

    obj_ret = get_transaction_data(state.detail.provider, state.detail.external_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(FatalError(f"Transaction projection not found aggregate_id={aggregate_id}"))

    return Result.ok(obj)


@Result.shield_exception()
def project_transaction_data(state: TransactionState) -> Result[None, FatalError]:
    aggregate_id = transaction_aggregate_id(state.detail.provider, state.detail.external_id)
    repo = injector.get(ProjectionProgressInterface)
    filter = ProjectionProgressFilterOption(projector=ProjectorName.TRANSACTION, aggregate_type=TRANSACTION_AGGREGATE_TYPE, aggregate_id=aggregate_id)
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

    save_ret = save_transaction_data(state)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_progress = ProjectionProgressData(
        id=progress.id if progress is not None else 0,
        aggregate_type=TRANSACTION_AGGREGATE_TYPE,
        aggregate_id=aggregate_id,
        projector=ProjectorName.TRANSACTION,
        last_applied_seq=state.seq,
    )
    progress_ret = repo.bulk_save([new_progress])
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_transaction_data(state: TransactionState) -> Result[None, FatalError]:
    detail = state.detail
    user_ret = get_user_data(ulid=detail.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=detail.external_id, user_ulid=detail.user_ulid)
        return Result.err(FatalError("Payment user not found"))

    customer_ret = save_payment_customer_data(user.user.id, detail.provider, detail.customer_id)
    if customer_ret.is_err:
        return Result.err(customer_ret.err_value)

    customer_id = customer_ret.ok_value
    subscription_id = 0
    price_id = 0
    if len(detail.subscription_external_id) > 0:
        subscription_repo = injector.get(SubscriptionInterface)
        subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(provider=detail.provider.value, external_id=detail.subscription_external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
        if subscription_ids_ret.is_err:
            return Result.err(subscription_ids_ret.err_value)

        subscription_ids = subscription_ids_ret.ok_value
        if len(subscription_ids) == 0:
            log.warning("subscription not yet recorded", external_id=detail.external_id, subscription=detail.subscription_external_id)
            return Result.err(FatalError("Payment subscription not yet recorded"))

        subscription_id = subscription_ids[0]
        if detail.price_ulid == "":
            subscriptions_ret = subscription_repo.bulk_get(subscription_ids)
            if subscriptions_ret.is_err:
                return Result.err(subscriptions_ret.err_value)

            subscriptions = subscriptions_ret.ok_value
            price_id = subscriptions[0].price_id

    seller_ret = get_product_seller_id_data(detail.product_code)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller_id = seller_ret.ok_value
    price_ret = get_price_data(detail.price_ulid)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    price = price_ret.ok_value
    if price is not None:
        price_id = price.id

    obj_ret = get_transaction_data(detail.provider, detail.external_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if price_id == 0 and obj is not None:
        purchase_repo = injector.get(PurchaseInterface)
        purchase_ids_ret = purchase_repo.get_ids(PurchaseFilterOption(transaction_id=obj.id), PurchaseSortOption(), PurchasePageOption(limit=1))
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        purchases_ret = purchase_repo.bulk_get(purchase_ids)
        if purchases_ret.is_err:
            return Result.err(purchases_ret.err_value)

        purchases = purchases_ret.ok_value
        if len(purchases) > 0:
            price_id = purchases[0].price_id

    status = convert_status(state)
    data = TransactionData(
        id=obj.id if obj is not None else 0,
        payment_customer_id=customer_id,
        subscription_id=subscription_id,
        price_id=price_id,
        seller_id=seller_id,
        external_id=detail.external_id,
        receipt_number=detail.receipt_number,
        status=status,
        currency=detail.currency,
        tax_rate=TAX_RATE,
        paid_at=detail.paid_at,
        last_event_at=state.last_occurred_at,
    )
    repo = injector.get(TransactionInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    log.info("projected", external_id=detail.external_id, status=status.value)
    return Result.ok(None)


@Result.shield_exception()
def save_transaction_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_transaction_progress_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(EventStoreInterface)
    aggregate_ids_ret = repo.get_aggregate_ids(TRANSACTION_AGGREGATE_TYPE)
    if aggregate_ids_ret.is_err:
        return Result.err(aggregate_ids_ret.err_value)

    aggregate_ids = aggregate_ids_ret.ok_value
    for aggregate_id in aggregate_ids:
        state_ret = get_transaction_state_data(aggregate_id)
        if state_ret.is_err:
            return Result.err(state_ret.err_value)

        state = state_ret.ok_value
        project_ret = project_transaction_data(state)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    log.info("reprojected", projector=ProjectorName.TRANSACTION.value, count=len(aggregate_ids))
    return Result.ok(len(aggregate_ids))


@Result.shield_exception()
def delete_transaction_projection_data() -> Result[None, FatalError]:
    repo = injector.get(TransactionInterface)
    ids_ret = repo.get_ids(TransactionFilterOption(), TransactionSortOption(), TransactionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    progress_ret = delete_transaction_progress_data()
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_transaction_progress_data() -> Result[None, FatalError]:
    repo = injector.get(ProjectionProgressInterface)
    ids_ret = repo.get_ids(ProjectionProgressFilterOption(projector=ProjectorName.TRANSACTION), ProjectionProgressSortOption(), ProjectionProgressPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

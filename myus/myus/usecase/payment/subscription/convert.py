from dataclasses import replace
from datetime import datetime, timezone
from typing import assert_never
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption as ProjectionProgressFilterOption, PageOption as ProjectionProgressPageOption, ProjectionProgressInterface, SortOption as ProjectionProgressSortOption
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.event.data import ProviderSubscriptionData
from myus.domain.payment.plan import PLAN_MAP, get_plan
from myus.domain.payment.provider.data import CancelFailedData, CancelResult, CancelSuccessData
from myus.domain.payment.subscription.apply import replay
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.decide import accept_provider_state, request_cancellation, fail_cancellation
from myus.domain.payment.subscription.event import SUBSCRIPTION_AGGREGATE_TYPE, subscription_aggregate_id
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.domain.payment.subscription.state import ActiveSubscription, EndedSubscription, IncompleteSubscription, PastDueSubscription, SubscriptionState, convert_status
from myus.domain.user.data import UserAllData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, ConflictError, FatalError, FindError, HistoryCorruptedError, HistoryError, NotFoundError, Result, ValidationError
from myus.utils.enum.es import ProjectorName
from myus.utils.enum.payment import CancelError, PaymentProvider, SubscriptionStatus
from myus.utils.enum.user import PlanName
from myus.utils.functions.transaction import atomic_result
from ..common import get_payment_repository, save_payment_customer_data
from ..product.convert import get_price_data, get_subscription_price_data
from ..seller.convert import get_seller_ulid_data
from ...es.convert import handle_command
from ...user.convert import save_user_data
from ...user.core import get_user_data


@Result.shield_exception()
def get_active_subscription_data(user_id: int) -> Result[SubscriptionData | None, FatalError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_codes=list(PLAN_MAP)), SubscriptionSortOption(is_asc=False), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    not_canceled_at = datetime.min.replace(tzinfo=timezone.utc)
    active_subscriptions = [s for s in objs if s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE) and s.canceled_at == not_canceled_at]
    if len(active_subscriptions) == 0:
        return Result.ok(None)

    return Result.ok(active_subscriptions[0])


@Result.shield_exception()
def get_video_max_size_data(user_id: int) -> Result[int, FatalError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    return Result.ok(plan.max_video_size if plan is not None else 0)


@Result.shield_exception()
def get_video_ad_off_data(user_id: int) -> Result[bool, FatalError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    return Result.ok(plan.is_video_ad_off if plan is not None else False)


@Result.shield_exception()
def get_high_price_data(user_id: int) -> Result[bool, FatalError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    return Result.ok(plan.is_high_price if plan is not None else False)


@Result.shield_exception()
def get_subscription_state_data(aggregate_id: str) -> Result[SubscriptionState, HistoryError]:
    repo = injector.get(EventStoreInterface)
    load_ret = repo.load(SUBSCRIPTION_AGGREGATE_TYPE, aggregate_id, 0)
    if load_ret.is_err:
        return Result.err(load_ret.err_value)

    history = load_ret.ok_value
    state_ret = replay(history)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    if state is None:
        return Result.err(FatalError(f"Subscription aggregate not found aggregate_id={aggregate_id}"))

    return Result.ok(state)


@Result.shield_exception()
def save_subscription_event_data(provider_subscription: ProviderSubscriptionData, occurred_at: datetime) -> Result[SubscriptionState, CommandError]:
    price_ret = get_subscription_price_data(provider_subscription.provider, provider_subscription.price_external_id, provider_subscription.product_code, provider_subscription.started_at)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    price = price_ret.ok_value
    price_ulid = price.ulid if price is not None else ""
    repo = injector.get(EventStoreInterface)
    aggregate_id = subscription_aggregate_id(provider_subscription.provider, provider_subscription.external_id)
    command_ret = handle_command(repo, SUBSCRIPTION_AGGREGATE_TYPE, aggregate_id, replay, lambda state: accept_provider_state(state, provider_subscription, price_ulid, occurred_at), occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    state_ret = get_subscription_state_data(aggregate_id)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    return Result.ok(state)


@Result.shield_exception()
def save_cancellation_request_data(provider: PaymentProvider, external_id: str) -> Result[str, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = subscription_aggregate_id(provider, external_id)
    command_ret = handle_command(repo, SUBSCRIPTION_AGGREGATE_TYPE, aggregate_id, replay, request_cancellation, datetime.now(timezone.utc))
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    state_ret = get_subscription_state_data(aggregate_id)
    if state_ret.is_err:
        return Result.err(state_ret.err_value)

    state = state_ret.ok_value
    if not isinstance(state, ActiveSubscription | PastDueSubscription):
        return Result.err(FatalError(f"Subscription cancellation request not found aggregate_id={aggregate_id}"))

    return Result.ok(state.cancellation_request_id)


@Result.shield_exception()
def save_cancellation_failure_data(provider: PaymentProvider, external_id: str, error: CancelError) -> Result[None, CommandError]:
    repo = injector.get(EventStoreInterface)
    aggregate_id = subscription_aggregate_id(provider, external_id)
    command_ret = handle_command(repo, SUBSCRIPTION_AGGREGATE_TYPE, aggregate_id, replay, lambda state: fail_cancellation(state, error), datetime.now(timezone.utc))
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def cancel_subscription_data(user_id: int, subscription: SubscriptionData) -> Result[CancelResult, FindError]:
    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    provider = customers[0].provider
    request_ret = atomic_result(lambda: save_cancellation_request_data(provider, subscription.external_id))
    if request_ret.is_err:
        match request_ret.err_value:
            case ValidationError() as error:
                return Result.err(NotFoundError(error.message))
            case ConflictError() | HistoryCorruptedError() | FatalError() as error:
                log.error("cancel request not saved", user_id=user_id, external_id=subscription.external_id, error=str(error))
                return Result.err(FatalError("Payment cancel request not saved"))
            case _:
                assert_never(request_ret.err_value)

    request_id = request_ret.ok_value
    payment_repo = get_payment_repository(provider)
    cancel_ret = payment_repo.cancel_subscription(subscription.external_id, request_id)
    if cancel_ret.is_err:
        return Result.err(cancel_ret.err_value)

    cancellation = cancel_ret.ok_value
    if isinstance(cancellation, CancelFailedData):
        if cancellation.error == CancelError.NETWORK_ERROR:
            log.warning("cancel result unknown", user_id=user_id, external_id=subscription.external_id, request_id=request_id)
            return Result.ok(cancellation)

        failure_ret = atomic_result(lambda: save_cancellation_failure_data(provider, subscription.external_id, cancellation.error))
        if failure_ret.is_err:
            log.error("cancel failure not saved", user_id=user_id, external_id=subscription.external_id, error=str(failure_ret.err_value))
            return Result.err(FatalError("Payment cancel failure not saved"))

        return Result.ok(cancellation)

    if isinstance(cancellation, CancelSuccessData):
        provider_subscription_ret = payment_repo.get_subscription(subscription.external_id)
        if provider_subscription_ret.is_err:
            return Result.err(provider_subscription_ret.err_value)

        provider_subscription = provider_subscription_ret.ok_value
        save_ret = atomic_result(lambda: save_provider_subscription_data(provider_subscription, datetime.now(timezone.utc)))
        if save_ret.is_err:
            log.error("cancel not saved", user_id=user_id, external_id=subscription.external_id, error=str(save_ret.err_value))
            return Result.err(FatalError("Payment cancel not saved"))

        log.info("cancel succeeded", user_id=user_id, external_id=subscription.external_id)

    return Result.ok(cancellation)


@Result.shield_exception()
def save_provider_subscription_data(provider_subscription: ProviderSubscriptionData, occurred_at: datetime) -> Result[None, CommandError]:
    command_ret = save_subscription_event_data(provider_subscription, occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    state = command_ret.ok_value
    project_ret = project_subscription_data(state)
    if project_ret.is_err:
        return Result.err(project_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def project_subscription_data(state: SubscriptionState) -> Result[None, FatalError]:
    aggregate_id = subscription_aggregate_id(state.detail.provider, state.detail.external_id)
    repo = injector.get(ProjectionProgressInterface)
    filter = ProjectionProgressFilterOption(projector=ProjectorName.SUBSCRIPTION, aggregate_type=SUBSCRIPTION_AGGREGATE_TYPE, aggregate_id=aggregate_id)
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

    save_ret = save_subscription_data(state)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_progress = ProjectionProgressData(
        id=progress.id if progress is not None else 0,
        aggregate_type=SUBSCRIPTION_AGGREGATE_TYPE,
        aggregate_id=aggregate_id,
        projector=ProjectorName.SUBSCRIPTION,
        last_applied_seq=state.seq,
    )
    progress_ret = repo.bulk_save([new_progress])
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_subscription_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_subscription_projection_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(EventStoreInterface)
    aggregate_ids_ret = repo.get_aggregate_ids(SUBSCRIPTION_AGGREGATE_TYPE)
    if aggregate_ids_ret.is_err:
        return Result.err(aggregate_ids_ret.err_value)

    aggregate_ids = aggregate_ids_ret.ok_value
    for aggregate_id in aggregate_ids:
        state_ret = get_subscription_state_data(aggregate_id)
        if state_ret.is_err:
            return Result.err(state_ret.err_value)

        state = state_ret.ok_value
        project_ret = project_subscription_data(state)
        if project_ret.is_err:
            return Result.err(project_ret.err_value)

    log.info("reprojected", projector=ProjectorName.SUBSCRIPTION.value, count=len(aggregate_ids))
    return Result.ok(len(aggregate_ids))


@Result.shield_exception()
def delete_subscription_projection_data() -> Result[None, FatalError]:
    subscription_repo = injector.get(SubscriptionInterface)
    subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(), SubscriptionSortOption(), SubscriptionPageOption())
    if subscription_ids_ret.is_err:
        return Result.err(subscription_ids_ret.err_value)

    subscription_ids = subscription_ids_ret.ok_value
    obj_ret = subscription_repo.bulk_delete(subscription_ids)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    progress_repo = injector.get(ProjectionProgressInterface)
    progress_ids_ret = progress_repo.get_ids(ProjectionProgressFilterOption(projector=ProjectorName.SUBSCRIPTION), ProjectionProgressSortOption(), ProjectionProgressPageOption())
    if progress_ids_ret.is_err:
        return Result.err(progress_ids_ret.err_value)

    progress_ids = progress_ids_ret.ok_value
    progress_ret = progress_repo.bulk_delete(progress_ids)
    if progress_ret.is_err:
        return Result.err(progress_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_subscription_data(state: SubscriptionState) -> Result[None, FatalError]:
    detail = state.detail
    if len(detail.user_ulid) == 0:
        log.error("user_ulid missing", external_id=detail.external_id)
        return Result.ok(None)

    user_ret = get_user_data(ulid=detail.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=detail.external_id, user_ulid=detail.user_ulid)
        return Result.ok(None)

    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(provider=detail.provider.value, external_id=detail.external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    customer_ret = save_payment_customer_data(user.user.id, detail.provider, detail.customer_id)
    if customer_ret.is_err:
        return Result.err(customer_ret.err_value)

    customer_id = customer_ret.ok_value
    seller_ulid_ret = get_seller_ulid_data(detail.product_code)
    if seller_ulid_ret.is_err:
        return Result.err(seller_ulid_ret.err_value)

    seller_ulid = seller_ulid_ret.ok_value
    price_ret = get_price_data(detail.price_ulid) if detail.price_ulid != "" else get_subscription_price_data(detail.provider, "", detail.product_code, detail.started_at)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    price = price_ret.ok_value
    status = convert_status(state)
    obj = SubscriptionData(
        id=ids[0] if len(ids) > 0 else 0,
        payment_customer_id=customer_id,
        seller_id=seller_ulid,
        external_id=detail.external_id,
        product_code=detail.product_code,
        price_id=price.id if price is not None else 0,
        status=status,
        price=detail.price,
        started_at=detail.started_at,
        period_ends_at=detail.period_ends_at,
        canceled_at=detail.canceled_at,
        last_event_at=state.last_occurred_at,
    )
    obj_ret = repo.bulk_save([obj])
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    if detail.product_code in PLAN_MAP:
        user_plan_ret = save_user_plan_data(user, state)
        if user_plan_ret.is_err:
            return Result.err(user_plan_ret.err_value)

    log.info("updated_at", external_id=detail.external_id, status=status.value)
    return Result.ok(None)


@Result.shield_exception()
def save_user_plan_data(user: UserAllData, state: SubscriptionState) -> Result[None, FatalError]:
    detail = state.detail
    match state:
        case ActiveSubscription() | PastDueSubscription():
            user_plan = replace(
                user.user_plan,
                plan=detail.product_code,
                is_paid=True,
                started_at=detail.started_at,
                ends_at=detail.period_ends_at,
            )
        case EndedSubscription():
            repo = injector.get(SubscriptionInterface)
            ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user.user.id, product_codes=list(PLAN_MAP)), SubscriptionSortOption(), SubscriptionPageOption())
            if ids_ret.is_err:
                return Result.err(ids_ret.err_value)

            ids = ids_ret.ok_value
            objs_ret = repo.bulk_get(ids)
            if objs_ret.is_err:
                return Result.err(objs_ret.err_value)

            objs = objs_ret.ok_value
            active_subscriptions = [s for s in objs if s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)]
            if len(active_subscriptions) > 0:
                return Result.ok(None)

            user_plan = replace(user.user_plan, plan=PlanName.FREE, is_paid=False, ends_at=detail.period_ends_at)
        case IncompleteSubscription():
            return Result.ok(None)
        case _:
            assert_never(state)

    ret = save_user_data(replace(user, user_plan=user_plan))
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)

from dataclasses import replace
from datetime import date, datetime, timedelta, timezone
from typing import assert_never
from myus.domain.channel.interface import ChannelInterface
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.projection.data import ProjectionProgressData
from myus.domain.es.projection.interface import FilterOption as ProjectionProgressFilterOption, PageOption as ProjectionProgressPageOption, ProjectionProgressInterface, SortOption as ProjectionProgressSortOption
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.event.data import ProviderSubscriptionData
from myus.domain.payment.plan import PLAN_MAP, get_plan
from myus.domain.payment.price_notice.data import PriceNoticeData
from myus.domain.payment.price_notice.interface import FilterOption as PriceNoticeFilterOption, PageOption as PriceNoticePageOption, SortOption as PriceNoticeSortOption, PriceNoticeInterface
from myus.domain.payment.provider.data import CancelFailedData, CancelResult, CancelSuccessData, PlanChangeFailedData, PlanChangeSuccessData, PriceCreateFailedData
from myus.domain.payment.subscription.apply import replay
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.decide import accept_provider_state, request_cancellation, fail_cancellation
from myus.domain.payment.subscription.event import SUBSCRIPTION_AGGREGATE_TYPE, subscription_aggregate_id
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.domain.payment.subscription.state import ActiveSubscription, EndedSubscription, IncompleteSubscription, PastDueSubscription, SubscriptionState, convert_status
from myus.domain.product.data import ProductData
from myus.domain.user.data import UserAllData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, ConflictError, FatalError, FindError, HistoryCorruptedError, HistoryError, NotFoundError, Result, ValidationError
from myus.utils.enum.es import ProjectorName
from myus.utils.enum.i18n import Locale
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import CancelError, PaymentProvider, ProductStatus, ProductType, SubscriptionStatus
from myus.utils.enum.user import PlanName
from myus.utils.functions.common import create_frontend_url
from myus.utils.functions.mail import send_template_mail
from myus.utils.functions.map import country_locale, mail_locale
from myus.utils.functions.payment import price_text
from myus.utils.functions.transaction import atomic_result
from ..common import get_payment_repository, save_payment_customer_data
from ...es.convert import handle_command
from ...notification.convert import create_notification_data
from ...product.convert import find_price, get_price_data, get_price_external_id_data, get_price_product_data, get_subscription_price_data
from ...user.convert import save_user_data
from ...user.core import get_user_data


PRICE_NOTICE_DAYS = 30
NOTICE_RECENT = timedelta(days=1)


@Result.shield_exception()
def get_active_subscription_data(user_id: int) -> Result[SubscriptionData | None, FatalError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_type=ProductType.PLAN), SubscriptionSortOption(is_asc=False), SubscriptionPageOption())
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
    repo = injector.get(SubscriptionInterface)
    before_ids_ret = repo.get_ids(SubscriptionFilterOption(provider=provider_subscription.provider.value, external_id=provider_subscription.external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
    if before_ids_ret.is_err:
        return Result.err(before_ids_ret.err_value)

    before_ids = before_ids_ret.ok_value
    befores_ret = repo.bulk_get(before_ids)
    if befores_ret.is_err:
        return Result.err(befores_ret.err_value)

    befores = befores_ret.ok_value
    is_active_before = len(befores) > 0 and befores[0].status == SubscriptionStatus.ACTIVE

    command_ret = save_subscription_event_data(provider_subscription, occurred_at)
    if command_ret.is_err:
        return Result.err(command_ret.err_value)

    state = command_ret.ok_value
    project_ret = project_subscription_data(state)
    if project_ret.is_err:
        return Result.err(project_ret.err_value)

    if isinstance(state, ActiveSubscription) and not is_active_before and datetime.now(timezone.utc) - occurred_at < NOTICE_RECENT:
        notify_ret = notify_membership_joined_data(state)
        if notify_ret.is_err:
            log.error("membership joined notice error", external_id=state.detail.external_id, error=str(notify_ret.err_value))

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
    price_ret = get_price_data(detail.price_ulid) if detail.price_ulid != "" else get_subscription_price_data(detail.provider, "", detail.product_code, detail.started_at)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    price = price_ret.ok_value
    status = convert_status(state)
    obj = SubscriptionData(
        id=ids[0] if len(ids) > 0 else 0,
        payment_customer_id=customer_id,
        external_id=detail.external_id,
        price_id=price.id if price is not None else 0,
        status=status,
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
            ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user.user.id, product_type=ProductType.PLAN), SubscriptionSortOption(), SubscriptionPageOption())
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


@Result.shield_exception()
def get_live_subscriptions_data() -> Result[list[SubscriptionData], FatalError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(), SubscriptionSortOption(), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    not_canceled_at = datetime.min.replace(tzinfo=timezone.utc)
    return Result.ok([o for o in objs if o.price_id != 0 and o.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE) and o.canceled_at == not_canceled_at])


@Result.shield_exception()
def notify_price_change_data(subscription: SubscriptionData) -> Result[bool, FatalError]:
    product_ret = get_price_product_data(subscription.price_id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or product.status != ProductStatus.ON_SALE or product.price.id == subscription.price_id:
        return Result.ok(False)

    notice_repo = injector.get(PriceNoticeInterface)
    notice_ids_ret = notice_repo.get_ids(PriceNoticeFilterOption(subscription_id=subscription.id, price_id=product.price.id), PriceNoticeSortOption(), PriceNoticePageOption(limit=1))
    if notice_ids_ret.is_err:
        return Result.err(notice_ids_ret.err_value)

    notice_ids = notice_ids_ret.ok_value
    if len(notice_ids) > 0:
        return Result.ok(False)

    old_price = find_price(product, subscription.price_id)
    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    if old_price is None or len(customers) == 0:
        log.error("not found", subscription_id=subscription.id)
        return Result.ok(False)

    user_ret = get_user_data(user_id=customers[0].user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", subscription_id=subscription.id)
        return Result.ok(False)

    name_ret = get_product_name_data(product)
    if name_ret.is_err:
        return Result.err(name_ret.err_value)

    name, path = name_ret.ok_value
    new_price = product.price
    locale = country_locale(user.profile.country)
    is_raised = new_price.amount > old_price.amount
    applies_on = (datetime.now(timezone.utc) + timedelta(days=PRICE_NOTICE_DAYS)).date()
    context = {
        "name": name,
        "old_price": price_text(old_price.amount, old_price.currency, locale),
        "new_price": price_text(new_price.amount, new_price.currency, locale),
        "applies": price_applies_text(is_raised, applies_on, locale),
        "action_url": f"{create_frontend_url(locale)}{path}",
    }
    if not send_template_mail(f"registration/email/{mail_locale(locale).value}/price", context, user.user.email):
        log.error("price notice not sent", subscription_id=subscription.id)
        return Result.ok(False)

    save_ret = notice_repo.bulk_save([PriceNoticeData(id=0, subscription_id=subscription.id, price_id=new_price.id, notified_at=datetime.now(timezone.utc))])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if product.type == ProductType.MEMBERSHIP:
        type_no = NotificationTypeNo.PRICE_UP if is_raised else NotificationTypeNo.PRICE_DOWN
        notification_ret = create_notification_data(product.owner_id, user.user.id, type_no, new_price.id, NotificationObjectType.PRICE)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    log.info("price notice sent", subscription_id=subscription.id, price_id=new_price.id)
    return Result.ok(True)


@Result.shield_exception()
def notify_membership_joined_data(state: ActiveSubscription) -> Result[bool, FatalError]:
    detail = state.detail
    user_ret = get_user_data(ulid=detail.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=detail.external_id, user_ulid=detail.user_ulid)
        return Result.ok(False)

    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(provider=detail.provider.value, external_id=detail.external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        log.error("not found", external_id=detail.external_id)
        return Result.ok(False)

    product_ret = get_price_product_data(objs[0].price_id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or product.type != ProductType.MEMBERSHIP:
        return Result.ok(False)

    price = find_price(product, objs[0].price_id)
    name_ret = get_product_name_data(product)
    if name_ret.is_err:
        return Result.err(name_ret.err_value)

    if price is None:
        log.error("not found", external_id=detail.external_id)
        return Result.ok(False)

    name, path = name_ret.ok_value
    locale = country_locale(user.profile.country)
    context = {
        "name": name,
        "price": price_text(price.amount, price.currency, locale),
        "renews": date_text(detail.period_ends_at.date(), locale),
        "action_url": f"{create_frontend_url(locale)}{path}",
    }
    if not send_template_mail(f"registration/email/{mail_locale(locale).value}/joined", context, user.user.email):
        log.error("membership joined notice not sent", external_id=detail.external_id)
        return Result.ok(False)

    log.info("membership joined notice sent", external_id=detail.external_id)
    return Result.ok(True)


@Result.shield_exception()
def notify_canceled_data(user_id: int, subscription: SubscriptionData, period_ends_at: datetime) -> Result[bool, FatalError]:
    user_ret = get_user_data(user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.ok(False)

    product_ret = get_price_product_data(subscription.price_id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.error("not found", external_id=subscription.external_id)
        return Result.ok(False)

    locale = country_locale(user.profile.country)
    context = {
        "name": product.name,
        "ends": date_text(period_ends_at.date(), locale),
        "action_url": f"{create_frontend_url(locale)}/setting/payment",
    }
    if not send_template_mail(f"registration/email/{mail_locale(locale).value}/canceled", context, user.user.email):
        log.error("canceled notice not sent", external_id=subscription.external_id)
        return Result.ok(False)

    log.info("canceled notice sent", external_id=subscription.external_id)
    return Result.ok(True)


@Result.shield_exception()
def notify_payment_failed_data(provider: PaymentProvider, user_ulid: str, external_id: str) -> Result[bool, FatalError]:
    user_ret = get_user_data(ulid=user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=external_id, user_ulid=user_ulid)
        return Result.ok(False)

    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(provider=provider.value, external_id=external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        log.error("not found", external_id=external_id)
        return Result.ok(False)

    product_ret = get_price_product_data(objs[0].price_id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.error("not found", external_id=external_id)
        return Result.ok(False)

    name_ret = get_product_name_data(product)
    if name_ret.is_err:
        return Result.err(name_ret.err_value)

    name, _ = name_ret.ok_value
    locale = country_locale(user.profile.country)
    context = {"name": name, "action_url": f"{create_frontend_url(locale)}/setting/payment"}
    if not send_template_mail(f"registration/email/{mail_locale(locale).value}/failed", context, user.user.email):
        log.error("payment failed notice not sent", external_id=external_id)
        return Result.ok(False)

    log.info("payment failed notice sent", external_id=external_id)
    return Result.ok(True)


@Result.shield_exception()
def apply_price_change_data(subscription: SubscriptionData) -> Result[bool, FatalError]:
    product_ret = get_price_product_data(subscription.price_id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or product.status != ProductStatus.ON_SALE or product.price.id == subscription.price_id:
        return Result.ok(False)

    notice_repo = injector.get(PriceNoticeInterface)
    notice_ids_ret = notice_repo.get_ids(PriceNoticeFilterOption(subscription_id=subscription.id, price_id=product.price.id), PriceNoticeSortOption(), PriceNoticePageOption(limit=1))
    if notice_ids_ret.is_err:
        return Result.err(notice_ids_ret.err_value)

    notice_ids = notice_ids_ret.ok_value
    notices_ret = notice_repo.bulk_get(notice_ids)
    if notices_ret.is_err:
        return Result.err(notices_ret.err_value)

    notices = notices_ret.ok_value
    old_price = find_price(product, subscription.price_id)
    if len(notices) == 0 or old_price is None:
        return Result.ok(False)

    now = datetime.now(timezone.utc)
    is_raised = product.price.amount > old_price.amount
    if is_raised and notices[0].notified_at > now - timedelta(days=PRICE_NOTICE_DAYS):
        return Result.ok(False)

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    if len(customers) == 0:
        log.error("not found", subscription_id=subscription.id)
        return Result.ok(False)

    name_ret = get_product_name_data(product)
    if name_ret.is_err:
        return Result.err(name_ret.err_value)

    name, _ = name_ret.ok_value
    provider = customers[0].provider
    price_external_ret = get_price_external_id_data(provider, product, name)
    if price_external_ret.is_err:
        return Result.err(price_external_ret.err_value)

    price_external_id = price_external_ret.ok_value
    if isinstance(price_external_id, PriceCreateFailedData):
        log.error("price not created", subscription_id=subscription.id, error=price_external_id.error.value, message=price_external_id.message)
        return Result.ok(False)

    payment_repo = get_payment_repository(provider)
    change_ret = payment_repo.change_price(subscription.external_id, price_external_id, f"price_change_{subscription.external_id}_{product.price.ulid}")
    if change_ret.is_err:
        return Result.err(change_ret.err_value)

    change = change_ret.ok_value
    match change:
        case PlanChangeSuccessData(subscription=provider_subscription):
            save_ret = atomic_result(lambda: save_provider_subscription_data(provider_subscription, now))
            if save_ret.is_err:
                log.error("price change not saved", subscription_id=subscription.id, error=str(save_ret.err_value))
                return Result.err(FatalError("Price change not saved"))

            log.info("price changed", subscription_id=subscription.id, price_id=product.price.id)
            return Result.ok(True)
        case PlanChangeFailedData(error=error, message=message):
            log.error("price change failed", subscription_id=subscription.id, error=error.value, message=message)
            return Result.ok(False)
        case _:
            assert_never(change)


@Result.shield_exception()
def get_product_name_data(product: ProductData) -> Result[tuple[str, str], FatalError]:
    if product.type == ProductType.PLAN:
        return Result.ok((product.name, "/setting/payment"))

    repo = injector.get(ChannelInterface)
    channels_ret = repo.bulk_get([product.items[0].object_id] if len(product.items) > 0 else [])
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    if len(channels) == 0:
        return Result.ok((product.name, "/setting/payment"))

    channel = channels[0]
    return Result.ok((channel.name, f"/userpage/{channel.owner.ulid}"))


def date_text(day: date, locale: Locale) -> str:
    if locale == Locale.JA:
        return f"{day.year}年{day.month}月{day.day}日"
    return day.isoformat()


def price_applies_text(is_raised: bool, applies_on: date, locale: Locale) -> str:
    if not is_raised:
        return "次の請求から変わります。" if locale == Locale.JA else "It changes from your next bill."
    if locale == Locale.JA:
        return f"{applies_on.year}年{applies_on.month}月{applies_on.day}日 以降の請求から変わります。"
    return f"It changes from your first bill on or after {applies_on.isoformat()}."

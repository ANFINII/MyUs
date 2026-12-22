from datetime import datetime, timezone
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.plan import get_plan, PLANS
from myus.domain.payment.provider.data import CancelResult, CancelSuccessData, CheckoutData, CheckoutFailedData, CheckoutResult, CustomerData, MarketplaceData, PaymentMethodSessionResult, PlanChangeFailedData, PlanChangeResult, PlanChangeSuccessData, PriceCreateFailedData, RedirectUrlsData, RevokeResult, RevokeSuccessData
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, FindError, NotFoundError, Result, ValidationError, InputError
from myus.utils.enum.payment import ProductType, SubscriptionStatus, PaymentType
from myus.utils.enum.user import PlanName
from myus.utils.functions.map import price_create_checkout_error, price_create_plan_change_error
from myus.utils.functions.transaction import atomic_result
from myus.domain.payment.data import MoneyData
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.functions.common import create_frontend_url
from .convert import apply_price_change_data, get_live_subscriptions_data, get_active_subscription_data, notify_price_change_data, cancel_subscription_data, notify_canceled_data, save_provider_subscription_data, save_subscription_projection_data
from .dto import PaymentPlanDTO
from ..common import get_payment_repository, CHECKOUT_PROVIDER
from ...product.convert import get_plan_product_data, get_plan_products_data, get_price_external_id_data
from ...user.core import get_user_data


@Result.shield_exception()
def create_checkout(user_id: int, plan_name: str, locale: Locale) -> Result[CheckoutResult, InputError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    plan = get_plan(plan_name)
    if plan is None:
        log.warning("unknown plan", plan=plan_name)
        return Result.err(NotFoundError("error.planNotFound"))

    if plan.name == PlanName.ULTIMATE:
        log.warning("ultimate plan requested", user_id=user_id)
        return Result.err(ValidationError("error.planNotAvailable"))

    subscription_repo = injector.get(SubscriptionInterface)
    subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_type=ProductType.PLAN), SubscriptionSortOption(), SubscriptionPageOption())
    if subscription_ids_ret.is_err:
        return Result.err(subscription_ids_ret.err_value)

    subscription_ids = subscription_ids_ret.ok_value
    objs_ret = subscription_repo.bulk_get(subscription_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if any(s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE) for s in objs):
        log.warning("already subscribed", user_id=user_id, plan=plan_name)
        return Result.err(ValidationError("error.subscribed"))

    product_ret = get_plan_product_data(plan.name)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.error("plan product not found", plan=plan_name)
        return Result.err(NotFoundError("error.planNotFound"))

    price_external_ret = get_price_external_id_data(CHECKOUT_PROVIDER, product, plan.name)
    if price_external_ret.is_err:
        return Result.err(price_external_ret.err_value)

    price_external_id = price_external_ret.ok_value
    if isinstance(price_external_id, PriceCreateFailedData):
        return Result.ok(CheckoutFailedData(error=price_create_checkout_error(price_external_id.error), message=price_external_id.message))

    frontend_url = create_frontend_url(locale)
    data = CheckoutData(
        product_code=plan.name,
        price_ulid=product.price.ulid,
        price_external_id=price_external_id,
        description=plan.description,
        price=MoneyData(amount=product.price.amount, currency=product.price.currency),
        payment_type=PaymentType.SUBSCRIPTION,
        locale=locale,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(
            success_url=f"{frontend_url}/setting/payment/success",
            cancel_url=f"{frontend_url}/setting/payment/cancel",
        ),
        marketplace=MarketplaceData(seller_id="", application_fee=MoneyData(amount=0, currency=product.price.currency)),
    )

    repo = get_payment_repository(CHECKOUT_PROVIDER)
    checkout_ret = repo.create_checkout(data)
    if checkout_ret.is_err:
        return Result.err(checkout_ret.err_value)

    checkout = checkout_ret.ok_value
    return Result.ok(checkout)


@Result.shield_exception()
def get_subscription(user_id: int) -> Result[SubscriptionData | None, FatalError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_type=ProductType.PLAN), SubscriptionSortOption(is_asc=False), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    current_subscriptions = [s for s in objs if s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)]
    if len(current_subscriptions) == 0:
        return Result.ok(None)

    return Result.ok(current_subscriptions[0])


@Result.shield_exception()
def get_plan_prices() -> Result[list[PaymentPlanDTO], FatalError]:
    products_ret = get_plan_products_data()
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    prices = {p.name: MoneyData(amount=p.price.amount, currency=p.price.currency) for p in products}
    return Result.ok([PaymentPlanDTO(name=p.name, price=prices.get(p.name, MoneyData(amount=0, currency=Currency.JPY))) for p in PLANS])


@Result.shield_exception()
def cancel_subscription(user_id: int, is_notified: bool = True) -> Result[CancelResult, FindError]:
    obj_ret = get_active_subscription_data(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    cancel_ret = cancel_subscription_data(user_id, obj)
    if cancel_ret.is_err:
        return Result.err(cancel_ret.err_value)

    cancellation = cancel_ret.ok_value
    if is_notified and isinstance(cancellation, CancelSuccessData):
        notify_ret = notify_canceled_data(user_id, obj, cancellation.period_ends_at)
        if notify_ret.is_err:
            log.error("canceled notice error", user_id=user_id, error=str(notify_ret.err_value))

    return Result.ok(cancellation)


@Result.shield_exception()
def revoke_cancellation(user_id: int) -> Result[RevokeResult, InputError]:
    obj_ret = get_subscription(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    if obj.canceled_at == datetime.min.replace(tzinfo=timezone.utc):
        return Result.err(ValidationError("error.cancelNotScheduled"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([obj.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    repo = get_payment_repository(customers[0].provider)
    revoke_ret = repo.revoke_cancellation(obj.external_id)
    if revoke_ret.is_err:
        return Result.err(revoke_ret.err_value)

    revoke = revoke_ret.ok_value
    if isinstance(revoke, RevokeSuccessData):
        save_ret = atomic_result(lambda: save_provider_subscription_data(revoke.subscription, datetime.now(timezone.utc)))
        if save_ret.is_err:
            log.error("cancel revoke not saved", user_id=user_id, external_id=obj.external_id, error=str(save_ret.err_value))
            return Result.err(FatalError("Payment cancel revoke not saved"))

        log.info("cancel revoked", user_id=user_id, external_id=obj.external_id)

    return Result.ok(revoke)


@Result.shield_exception()
def change_plan(user_id: int, plan_name: str) -> Result[PlanChangeResult, InputError]:
    plan = get_plan(plan_name)
    if plan is None:
        log.warning("unknown plan", plan=plan_name)
        return Result.err(NotFoundError("error.planNotFound"))

    if plan.name == PlanName.FREE:
        return Result.err(ValidationError("error.planChangeToFree"))

    if plan.name == PlanName.ULTIMATE:
        log.warning("ultimate plan requested", user_id=user_id)
        return Result.err(ValidationError("error.planNotAvailable"))

    obj_ret = get_active_subscription_data(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    product_ret = get_plan_product_data(plan.name)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.error("plan product not found", plan=plan_name)
        return Result.err(NotFoundError("error.planNotFound"))

    subscription_repo = injector.get(SubscriptionInterface)
    same_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(external_id=obj.external_id, product_ids=[product.id]), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
    if same_ids_ret.is_err:
        return Result.err(same_ids_ret.err_value)

    same_ids = same_ids_ret.ok_value
    if len(same_ids) > 0:
        return Result.err(ValidationError("error.planChangeSame"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([obj.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    price_external_ret = get_price_external_id_data(customers[0].provider, product, plan.name)
    if price_external_ret.is_err:
        return Result.err(price_external_ret.err_value)

    price_external_id = price_external_ret.ok_value
    if isinstance(price_external_id, PriceCreateFailedData):
        return Result.ok(PlanChangeFailedData(error=price_create_plan_change_error(price_external_id.error), message=price_external_id.message))

    repo = get_payment_repository(customers[0].provider)
    change_ret = repo.change_plan(obj.external_id, plan.name, price_external_id)
    if change_ret.is_err:
        return Result.err(change_ret.err_value)

    change = change_ret.ok_value
    if isinstance(change, PlanChangeSuccessData):
        save_ret = atomic_result(lambda: save_provider_subscription_data(change.subscription, datetime.now(timezone.utc)))
        if save_ret.is_err:
            log.error("plan change not saved", user_id=user_id, external_id=obj.external_id, error=str(save_ret.err_value))
            return Result.err(FatalError("Payment plan change not saved"))

        log.info("plan changed", user_id=user_id, external_id=obj.external_id, plan=plan_name)

    return Result.ok(change)


@Result.shield_exception()
def create_payment_method_session(user_id: int, locale: Locale) -> Result[PaymentMethodSessionResult, FindError]:
    obj_ret = get_subscription(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([obj.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    customer = customers[0]
    return_url = f"{create_frontend_url(locale)}/setting/payment"
    repo = get_payment_repository(customer.provider)
    session_ret = repo.create_payment_method_session(customer.external_id, return_url, locale)
    if session_ret.is_err:
        return Result.err(session_ret.err_value)

    session = session_ret.ok_value
    return Result.ok(session)


@Result.shield_exception()
def reproject_subscriptions() -> Result[int, CommandError]:
    return atomic_result(lambda: save_subscription_projection_data())


@Result.shield_exception()
def notify_price_changes() -> Result[int, FatalError]:
    objs_ret = get_live_subscriptions_data()
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    notified_count = 0
    for obj in objs:
        notified_ret = notify_price_change_data(obj)
        if notified_ret.is_err:
            return Result.err(notified_ret.err_value)

        is_notified = notified_ret.ok_value
        if is_notified:
            notified_count += 1

    return Result.ok(notified_count)


@Result.shield_exception()
def apply_price_changes() -> Result[int, FatalError]:
    objs_ret = get_live_subscriptions_data()
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    applied_count = 0
    for obj in objs:
        applied_ret = apply_price_change_data(obj)
        if applied_ret.is_err:
            return Result.err(applied_ret.err_value)

        is_applied = applied_ret.ok_value
        if is_applied:
            applied_count += 1

    return Result.ok(applied_count)

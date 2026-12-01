from datetime import datetime, timezone
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.plan import PLAN_MAP, get_plan, PLANS, plan_price
from myus.domain.payment.provider.data import CancelResult, CheckoutData, CheckoutResult, CustomerData, MarketplaceData, PaymentMethodSessionResult, PlanChangeResult, PlanChangeSuccessData, RedirectUrlsData, RevokeResult, RevokeSuccessData
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, FindError, NotFoundError, Result, ValidationError, InputError
from myus.utils.enum.payment import SubscriptionStatus, PaymentType
from myus.utils.enum.user import PlanName
from myus.utils.functions.map import country_currency
from myus.utils.functions.transaction import atomic_result
from myus.domain.payment.data import MoneyData
from myus.utils.enum.i18n import Locale
from myus.utils.functions.common import create_frontend_url
from .convert import get_active_subscription_data, cancel_subscription_data, save_provider_subscription_data, save_subscription_projection_data
from .dto import PaymentPlanDTO
from ..common import get_payment_repository, CHECKOUT_PROVIDER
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
    subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_codes=list(PLAN_MAP)), SubscriptionSortOption(), SubscriptionPageOption())
    if subscription_ids_ret.is_err:
        return Result.err(subscription_ids_ret.err_value)

    subscription_ids = subscription_ids_ret.ok_value
    subscriptions_ret = subscription_repo.bulk_get(subscription_ids)
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    if any(s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE) for s in subscriptions):
        log.warning("already subscribed", user_id=user_id, plan=plan_name)
        return Result.err(ValidationError("error.subscribed"))

    currency = country_currency(user.profile.country)
    frontend_url = create_frontend_url(locale)
    data = CheckoutData(
        product_code=plan.name,
        description=plan.description,
        price=plan_price(plan, currency),
        payment_type=PaymentType.SUBSCRIPTION,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(
            success_url=f"{frontend_url}/setting/payment/success",
            cancel_url=f"{frontend_url}/setting/payment/cancel",
        ),
        marketplace=MarketplaceData(seller_id="", application_fee=MoneyData(amount=0, currency=currency)),
        locale=locale,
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
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_codes=list(PLAN_MAP)), SubscriptionSortOption(is_asc=False), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    subscriptions_ret = repo.bulk_get(ids)
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    current_subscriptions = [s for s in subscriptions if s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)]
    if len(current_subscriptions) == 0:
        return Result.ok(None)

    return Result.ok(current_subscriptions[0])


@Result.shield_exception()
def get_plan_prices(user_id: int) -> Result[list[PaymentPlanDTO], FindError]:
    subscription_ret = get_subscription(user_id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is not None:
        currency = subscription.price.currency
    else:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is None:
            return Result.err(NotFoundError("error.userNotFound"))

        currency = country_currency(user.profile.country)

    return Result.ok([PaymentPlanDTO(name=p.name, price=plan_price(p, currency)) for p in PLANS])


@Result.shield_exception()
def cancel_subscription(user_id: int) -> Result[CancelResult, FindError]:
    subscription_ret = get_active_subscription_data(user_id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    cancel_ret = cancel_subscription_data(user_id, subscription)
    if cancel_ret.is_err:
        return Result.err(cancel_ret.err_value)

    cancellation = cancel_ret.ok_value
    return Result.ok(cancellation)


@Result.shield_exception()
def revoke_cancellation(user_id: int) -> Result[RevokeResult, InputError]:
    subscription_ret = get_subscription(user_id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    if subscription.canceled_at == datetime.min.replace(tzinfo=timezone.utc):
        return Result.err(ValidationError("error.cancelNotScheduled"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    repo = get_payment_repository(customers[0].provider)
    revoke_ret = repo.revoke_cancellation(subscription.external_id)
    if revoke_ret.is_err:
        return Result.err(revoke_ret.err_value)

    revoke = revoke_ret.ok_value
    if isinstance(revoke, RevokeSuccessData):
        save_ret = atomic_result(lambda: save_provider_subscription_data(revoke.subscription, datetime.now(timezone.utc)))
        if save_ret.is_err:
            log.error("cancel revoke not saved", user_id=user_id, external_id=subscription.external_id, error=str(save_ret.err_value))
            return Result.err(FatalError("Payment cancel revoke not saved"))

        log.info("cancel revoked", user_id=user_id, external_id=subscription.external_id)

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

    subscription_ret = get_active_subscription_data(user_id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    if subscription.product_code == plan.name:
        return Result.err(ValidationError("error.planChangeSame"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
    if customers_ret.is_err:
        return Result.err(customers_ret.err_value)

    customers = customers_ret.ok_value
    repo = get_payment_repository(customers[0].provider)
    change_ret = repo.change_plan(subscription.external_id, plan.name)
    if change_ret.is_err:
        return Result.err(change_ret.err_value)

    change = change_ret.ok_value
    if isinstance(change, PlanChangeSuccessData):
        save_ret = atomic_result(lambda: save_provider_subscription_data(change.subscription, datetime.now(timezone.utc)))
        if save_ret.is_err:
            log.error("plan change not saved", user_id=user_id, external_id=subscription.external_id, error=str(save_ret.err_value))
            return Result.err(FatalError("Payment plan change not saved"))

        log.info("plan changed", user_id=user_id, external_id=subscription.external_id, plan=plan_name)

    return Result.ok(change)


@Result.shield_exception()
def create_payment_method_session(user_id: int, locale: Locale) -> Result[PaymentMethodSessionResult, FindError]:
    subscription_ret = get_subscription(user_id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is None:
        return Result.err(NotFoundError("error.subscriptionNotFound"))

    customer_repo = injector.get(PaymentCustomerInterface)
    customers_ret = customer_repo.bulk_get([subscription.payment_customer_id])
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

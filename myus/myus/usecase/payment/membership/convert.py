from datetime import datetime, timezone
from myus.domain.channel.data import ChannelData
from myus.domain.media.chat.data import ChatData
from myus.domain.payment.plan import PLAN_MAP, get_plan
from myus.domain.payment.provider.data import CancelResult
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, Result
from myus.utils.enum.payment import ProductType, SubscriptionStatus
from ..product.convert import get_product_data, get_purchase_ids_data
from ..subscription.convert import cancel_subscription_data
from ...user.core import get_user_data


@Result.shield_exception()
def get_membership_subscription_data(user_id: int, product_code: str) -> Result[SubscriptionData | None, FatalError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id, product_codes=[product_code]), SubscriptionSortOption(is_asc=False), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    subscriptions_ret = repo.bulk_get(ids)
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    active_subscriptions = [s for s in subscriptions if s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)]
    return Result.ok(active_subscriptions[0] if len(active_subscriptions) > 0 else None)


@Result.shield_exception()
def cancel_memberships_data(user_id: int) -> Result[list[CancelResult], FindError]:
    repo = injector.get(SubscriptionInterface)
    ids_ret = repo.get_ids(SubscriptionFilterOption(customer_user_id=user_id), SubscriptionSortOption(), SubscriptionPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    subscriptions_ret = repo.bulk_get(ids)
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    not_canceled_at = datetime.min.replace(tzinfo=timezone.utc)
    memberships = [s for s in subscriptions if s.product_code not in PLAN_MAP and s.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE) and s.canceled_at == not_canceled_at]

    cancellations: list[CancelResult] = []
    for subscription in memberships:
        cancel_ret = cancel_subscription_data(user_id, subscription)
        if cancel_ret.is_err:
            return Result.err(cancel_ret.err_value)

        cancellation = cancel_ret.ok_value
        cancellations.append(cancellation)

    return Result.ok(cancellations)


@Result.shield_exception()
def get_channel_member_data(channel: ChannelData, user_id: int | None) -> Result[bool, FatalError]:
    if user_id == channel.owner.id:
        return Result.ok(True)

    if user_id is None:
        return Result.ok(False)

    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        return Result.ok(False)

    subscription_ret = get_membership_subscription_data(user_id, product.ulid)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    return Result.ok(subscription is not None)


@Result.shield_exception()
def check_limited_data(user_id: int, channel: ChannelData) -> Result[None, AccessError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    if plan is None or not plan.is_membership:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.membershipPlanRequired"))

    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.info("membership not open", channel_ulid=channel.ulid)
        return Result.err(ForbiddenError("error.limitedNotOpen"))

    return Result.ok(None)


@Result.shield_exception()
def get_chat_joinable_data(chat: ChatData, user_id: int | None) -> Result[bool, FatalError]:
    if chat.is_limited:
        member_ret = get_channel_member_data(chat.channel, user_id)
        if member_ret.is_err:
            return Result.err(member_ret.err_value)

        is_member = member_ret.ok_value
        if not is_member:
            return Result.ok(False)

    product_ret = get_product_data(ProductType.CHAT, chat.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or user_id == chat.channel.owner.id:
        return Result.ok(True)

    if user_id is None:
        return Result.ok(False)

    purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    return Result.ok(len(purchase_ids) > 0)

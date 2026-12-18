from dataclasses import replace
from datetime import datetime, timezone
from typing import assert_never
from myus.domain.channel.interface import ChannelInterface
from myus.domain.payment.plan import get_plan
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.domain.product.validation import validate_membership_open
from myus.domain.payment.provider.data import CancelFailedData, CancelResult, CancelSuccessData, CheckoutData, CheckoutFailedData, CheckoutResult, CustomerData, MarketplaceData, PriceCreateFailedData, RedirectUrlsData
from myus.domain.payment.subscription.data import SubscriptionData
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidationError, InputError, WriteError
from myus.utils.enum.payment import CancelError, PriceInterval, PriceType, ProductItemType, ProductStatus, ProductType, PaymentType
from myus.domain.payment.data import MoneyData
from myus.utils.enum.i18n import Locale
from myus.utils.functions.common import create_frontend_url
from myus.utils.functions.map import price_create_checkout_error
from .convert import cancel_memberships_data, get_membership_subscription_data, get_membership_subscriptions_data
from .dto import PaymentMembershipDTO, PaymentMembershipJoinDTO, PaymentMembershipMemberDTO
from ..common import PLATFORM_FEE_RATE, get_payment_repository
from ..seller.convert import get_payment_seller_data, get_seller_currency_data
from ..subscription.convert import cancel_subscription_data
from ...channel.core import get_channel_data
from ...product.convert import find_price, get_price_external_id_data, get_product_data
from ...user.core import get_user_data


@Result.shield_exception()
def get_membership(user_id: int | None, channel_ulid: str) -> Result[PaymentMembershipDTO, FindError]:
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    owner_ret = get_user_data(user_id=channel.owner.id)
    if owner_ret.is_err:
        return Result.err(owner_ret.err_value)

    owner = owner_ret.ok_value
    banner = owner.mypage.banner if owner is not None else ""
    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        return Result.ok(PaymentMembershipDTO(price=None, description="", member_count=0, banner=banner, is_closed=False, is_member=False, is_canceled=False, period_ends_at=None))

    members_ret = get_membership_subscriptions_data(SubscriptionFilterOption(product_ids=[product.id]))
    if members_ret.is_err:
        return Result.err(members_ret.err_value)

    members = members_ret.ok_value
    member_count = len(members)
    subscription: SubscriptionData | None = None
    if user_id is not None:
        subscription_ret = get_membership_subscription_data(user_id, product.id)
        if subscription_ret.is_err:
            return Result.err(subscription_ret.err_value)

        subscription = subscription_ret.ok_value

    if product.status != ProductStatus.ON_SALE and subscription is None:
        return Result.ok(PaymentMembershipDTO(price=None, description="", member_count=0, banner=banner, is_closed=False, is_member=False, is_canceled=False, period_ends_at=None))

    owner_plan = get_plan(owner.user_plan.plan) if owner is not None else None
    is_closed = owner_plan is None or not owner_plan.is_membership or product.status != ProductStatus.ON_SALE
    if subscription is None:
        return Result.ok(PaymentMembershipDTO(price=MoneyData(amount=product.price.amount, currency=product.price.currency), description=product.description, member_count=member_count, banner=banner, is_closed=is_closed, is_member=False, is_canceled=False, period_ends_at=None))

    is_canceled = subscription.canceled_at != datetime.min.replace(tzinfo=timezone.utc)
    return Result.ok(PaymentMembershipDTO(price=MoneyData(amount=product.price.amount, currency=product.price.currency), description=product.description, member_count=member_count, banner=banner, is_closed=is_closed, is_member=True, is_canceled=is_canceled, period_ends_at=subscription.period_ends_at))


@Result.shield_exception()
def get_membership_joins(user_id: int) -> Result[list[PaymentMembershipJoinDTO], FatalError]:
    subscriptions_ret = get_membership_subscriptions_data(SubscriptionFilterOption(customer_user_id=user_id, product_type=ProductType.MEMBERSHIP))
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    if len(subscriptions) == 0:
        return Result.ok([])

    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(price_ids=[s.price_id for s in subscriptions]), ProductSortOption(), ProductPageOption())
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    product_ids = product_ids_ret.ok_value
    products_ret = product_repo.bulk_get(product_ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    channel_repo = injector.get(ChannelInterface)
    channels_ret = channel_repo.bulk_get([p.items[0].object_id for p in products if len(p.items) > 0])
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    channel_map = {c.id: c for c in channels}
    not_canceled_at = datetime.min.replace(tzinfo=timezone.utc)
    joins: list[PaymentMembershipJoinDTO] = []
    for subscription in subscriptions:
        product = next((p for p in products if find_price(p, subscription.price_id) is not None), None)
        price = find_price(product, subscription.price_id) if product is not None else None
        channel = channel_map.get(product.items[0].object_id) if product is not None and len(product.items) > 0 else None
        if price is None or channel is None:
            log.error("not found", subscription_id=subscription.id)
            continue

        joins.append(PaymentMembershipJoinDTO(channel=channel, price=MoneyData(amount=price.amount, currency=price.currency), started_at=subscription.started_at, period_ends_at=subscription.period_ends_at, is_canceled=subscription.canceled_at != not_canceled_at))

    return Result.ok(joins)


@Result.shield_exception()
def get_membership_members(user_id: int) -> Result[list[PaymentMembershipMemberDTO], FatalError]:
    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(owner_id=user_id, type=ProductType.MEMBERSHIP), ProductSortOption(), ProductPageOption())
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    product_ids = product_ids_ret.ok_value
    if len(product_ids) == 0:
        return Result.ok([])

    subscriptions_ret = get_membership_subscriptions_data(SubscriptionFilterOption(product_ids=product_ids))
    if subscriptions_ret.is_err:
        return Result.err(subscriptions_ret.err_value)

    subscriptions = subscriptions_ret.ok_value
    now = datetime.now(timezone.utc)
    not_canceled_at = datetime.min.replace(tzinfo=timezone.utc)
    members: list[PaymentMembershipMemberDTO] = []
    for subscription in subscriptions:
        is_canceled = subscription.canceled_at != not_canceled_at
        ended_at = min(now, subscription.period_ends_at) if is_canceled else now
        months = (ended_at.year - subscription.started_at.year) * 12 + ended_at.month - subscription.started_at.month + 1
        members.append(PaymentMembershipMemberDTO(started_at=subscription.started_at, months=months, is_canceled=is_canceled))

    return Result.ok(members)


@Result.shield_exception()
def save_membership(user_id: int, channel_ulid: str, price: int, description: str) -> Result[None, WriteError]:
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.forbidden"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    if plan is None or not plan.is_membership:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.membershipPlanRequired"))

    currency_ret = get_seller_currency_data(user_id)
    if currency_ret.is_err:
        return Result.err(currency_ret.err_value)

    currency = currency_ret.ok_value
    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or product.status != ProductStatus.ON_SALE:
        open_ret = validate_membership_open(channel.subscriber_count)
        if open_ret.is_err:
            log.info("subscriber required", channel_ulid=channel_ulid, subscriber_count=channel.subscriber_count)
            return Result.err(open_ret.err_value)

    data = ProductData(
        id=product.id if product is not None else 0,
        ulid=product.ulid if product is not None else "",
        owner_id=user_id,
        type=ProductType.MEMBERSHIP,
        name="",
        description=description,
        status=ProductStatus.ON_SALE,
        items=[ProductItemData(object_type=ProductItemType.CHANNEL, object_id=channel.id)],
        price=PriceData(id=0, ulid="", type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=currency, amount=price, created_at=datetime.min, externals=[]),
        past_prices=[],
    )
    repo = injector.get(ProductInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_membership(user_id: int, channel_ulid: str) -> Result[None, WriteError]:
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.forbidden"))

    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        return Result.err(NotFoundError("error.membershipNotFound"))

    if product.status != ProductStatus.ON_SALE:
        return Result.err(NotFoundError("error.membershipNotFound"))

    cancellations_ret = cancel_memberships_data(user_id, SubscriptionFilterOption(product_ids=[product.id]))
    if cancellations_ret.is_err:
        return Result.err(cancellations_ret.err_value)

    cancellations = cancellations_ret.ok_value
    for cancellation in cancellations:
        match cancellation:
            case CancelSuccessData() | CancelFailedData(error=CancelError.NOT_FOUND):
                continue
            case CancelFailedData(error=error, message=message):
                log.error("membership cancel failed", channel_ulid=channel_ulid, error=error.value, message=message)
                return Result.err(ValidationError("error.cancelFailed"))
            case _:
                assert_never(cancellation)

    repo = injector.get(ProductInterface)
    save_ret = repo.bulk_save([replace(product, status=ProductStatus.STOPPED)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def create_membership_checkout(user_id: int, channel_ulid: str, locale: Locale) -> Result[CheckoutResult, InputError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id == user_id:
        log.warning("own membership", channel_ulid=channel_ulid, user_id=user_id)
        return Result.err(ValidationError("error.joinSelf"))

    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None or product.status != ProductStatus.ON_SALE:
        return Result.err(NotFoundError("error.membershipNotFound"))

    owner_ret = get_user_data(user_id=channel.owner.id)
    if owner_ret.is_err:
        return Result.err(owner_ret.err_value)

    owner = owner_ret.ok_value
    owner_plan = get_plan(owner.user_plan.plan) if owner is not None else None
    if owner_plan is None or not owner_plan.is_membership:
        log.info("owner plan not membership", channel_ulid=channel_ulid)
        return Result.err(ValidationError("error.membershipClosed"))

    subscription_ret = get_membership_subscription_data(user_id, product.id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is not None:
        log.warning("already member", channel_ulid=channel_ulid, user_id=user_id)
        return Result.err(ValidationError("error.joined"))

    seller_ret = get_payment_seller_data(product.owner_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None or not seller.is_enabled:
        log.warning("seller not enabled", channel_ulid=channel_ulid, owner_id=product.owner_id)
        return Result.err(ValidationError("error.sellerNotEnabled"))

    price_external_ret = get_price_external_id_data(seller.provider, product, channel.name)
    if price_external_ret.is_err:
        return Result.err(price_external_ret.err_value)

    price_external_id = price_external_ret.ok_value
    if isinstance(price_external_id, PriceCreateFailedData):
        return Result.ok(CheckoutFailedData(error=price_create_checkout_error(price_external_id.error), message=price_external_id.message))

    userpage_url = f"{create_frontend_url(locale)}/userpage/{channel.owner.ulid}"
    data = CheckoutData(
        product_code=product.ulid,
        price_ulid=product.price.ulid,
        price_external_id=price_external_id,
        description=channel.name,
        price=MoneyData(amount=product.price.amount, currency=product.price.currency),
        payment_type=PaymentType.SUBSCRIPTION,
        locale=locale,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(success_url=userpage_url, cancel_url=userpage_url),
        marketplace=MarketplaceData(seller_id=seller.external_id, application_fee=MoneyData(amount=product.price.amount * PLATFORM_FEE_RATE // 100, currency=product.price.currency)),
    )

    payment_repo = get_payment_repository(seller.provider)
    checkout_ret = payment_repo.create_checkout(data)
    if checkout_ret.is_err:
        return Result.err(checkout_ret.err_value)

    checkout = checkout_ret.ok_value
    return Result.ok(checkout)


@Result.shield_exception()
def cancel_membership(user_id: int, channel_ulid: str) -> Result[CancelResult, FindError]:
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    product_ret = get_product_data(ProductType.MEMBERSHIP, channel.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        return Result.err(NotFoundError("error.membershipNotFound"))

    subscription_ret = get_membership_subscription_data(user_id, product.id)
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    subscription = subscription_ret.ok_value
    if subscription is None or subscription.canceled_at != datetime.min.replace(tzinfo=timezone.utc):
        return Result.err(NotFoundError("error.membershipNotFound"))

    cancel_ret = cancel_subscription_data(user_id, subscription)
    if cancel_ret.is_err:
        return Result.err(cancel_ret.err_value)

    cancellation = cancel_ret.ok_value
    return Result.ok(cancellation)

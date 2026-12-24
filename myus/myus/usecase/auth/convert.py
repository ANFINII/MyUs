import hmac
from typing import assert_never
from django.utils import timezone
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.channel.interface import ChannelInterface
from myus.domain.payment.provider.data import CancelFailedData, CancelSuccessData
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, Result
from myus.utils.enum.payment import CancelError, ProductType
from myus.utils.functions.common import new_ulid
from myus.utils.functions.token import password_fingerprint
from ..payment.membership.convert import cancel_memberships_data
from ..payment.subscription.core import cancel_subscription


@Result.shield_exception()
def get_active_user_data(user_id: int) -> Result[UserAllData | None, FatalError]:
    repo = injector.get(UserInterface)
    ret = repo.bulk_get([user_id])
    if ret.is_err:
        return Result.err(ret.err_value)

    users = ret.ok_value
    if len(users) == 0 or not users[0].user.is_active:
        return Result.ok(None)

    return Result.ok(users[0])


@Result.shield_exception()
def create_user_data(data: UserAllData, channel_name: str) -> Result[None, FatalError]:
    repo = injector.get(UserInterface)
    channel_repo = injector.get(ChannelInterface)
    user_ret = repo.bulk_save(objs=[data])
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user_ids = user_ret.ok_value
    channel_ret = channel_repo.bulk_save([ChannelData(
        id=0,
        ulid=new_ulid(),
        avatar="",
        name=channel_name,
        description="",
        subscriber_count=0,
        is_default=True,
        ad_share_started_at=None,
        archived_at=None,
        created_at=timezone.now(),
        owner=ChannelOwnerData(id=user_ids[0], ulid="", nickname="", avatar="", banned_at=None),
    )])
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    return Result.ok(None)


def is_same_password(fingerprint: object, password_hash: str) -> bool:
    if not isinstance(fingerprint, str):
        return False
    return hmac.compare_digest(fingerprint, password_fingerprint(password_hash))


@Result.shield_exception()
def cancel_user_contracts_data(user_id: int) -> Result[str, FatalError]:
    cancel_ret = cancel_subscription(user_id, is_notified=False)
    if cancel_ret.is_err:
        match cancel_ret.err_value:
            case NotFoundError():
                log.info("no active subscription", user_id=user_id)
            case FatalError():
                return Result.err(cancel_ret.err_value)
            case _:
                assert_never(cancel_ret.err_value)
    else:
        cancellation = cancel_ret.ok_value
        match cancellation:
            case CancelSuccessData() | CancelFailedData(error=CancelError.NOT_FOUND):
                log.info("subscription canceled", user_id=user_id)
            case CancelFailedData(error=error, message=message):
                log.error("subscription cancel failed", user_id=user_id, error=error.value, message=message)
                return Result.ok("error.cancelFailed")
            case _:
                assert_never(cancellation)

    memberships_ret = cancel_memberships_data(user_id, SubscriptionFilterOption(customer_user_id=user_id, product_type=ProductType.MEMBERSHIP))
    if memberships_ret.is_err:
        match memberships_ret.err_value:
            case NotFoundError():
                log.info("no membership customer", user_id=user_id)
            case FatalError():
                return Result.err(memberships_ret.err_value)
            case _:
                assert_never(memberships_ret.err_value)
    else:
        membership_cancellations = memberships_ret.ok_value
        for membership_cancellation in membership_cancellations:
            match membership_cancellation:
                case CancelSuccessData() | CancelFailedData(error=CancelError.NOT_FOUND):
                    log.info("membership canceled", user_id=user_id)
                case CancelFailedData(error=error, message=message):
                    log.error("membership cancel failed", user_id=user_id, error=error.value, message=message)
                    return Result.ok("error.cancelFailed")
                case _:
                    assert_never(membership_cancellation)

    return Result.ok("")


@Result.shield_exception()
def cancel_channel_members_data(owner_id: int) -> Result[int, FatalError]:
    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(owner_id=owner_id, type=ProductType.MEMBERSHIP), ProductSortOption(), ProductPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(0)

    cancellations_ret = cancel_memberships_data(owner_id, SubscriptionFilterOption(product_ids=ids))
    if cancellations_ret.is_err:
        return Result.err(FatalError(cancellations_ret.err_value.message))

    cancellations = cancellations_ret.ok_value
    canceled_count = 0
    for cancellation in cancellations:
        match cancellation:
            case CancelSuccessData():
                canceled_count += 1
            case CancelFailedData(error=error, message=message):
                log.error("member cancel failed", owner_id=owner_id, error=error.value, message=message)
            case _:
                assert_never(cancellation)

    return Result.ok(canceled_count)

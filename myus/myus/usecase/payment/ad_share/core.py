from datetime import date, datetime, timedelta, timezone
from django.utils.timezone import localdate
from myus.domain.advertise.price import AD_SHARE_SUBSCRIBER_MIN, AD_SHARE_TRANSFER_DAY, AD_SHARE_VIEW_MIN
from myus.domain.advertise.share.data import AdvertiseShareData
from myus.domain.advertise.share.interface import AdvertiseShareInterface, FilterOption, PageOption, SortOption
from myus.domain.advertise.share_channel.data import AdvertiseShareChannelData
from myus.domain.advertise.share_channel.interface import AdvertiseShareChannelInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, NotFoundError, Result, ValidateError
from myus.utils.enum.advertise import AdShareStatus
from myus.utils.functions.transaction import atomic_result
from .convert import get_channel_view_count_data, get_estimated_shares_data, get_new_shares_data, get_share_channel_data, get_share_works_data, get_shares_data, get_waiting_shares_data, save_new_shares_data, share_status, transfer_share_data
from .dto import AdShareChannelDTO, AdShareDTO, AdShareMonthlyDTO, AdShareTransferDTO, AdShareWorkDTO
from ..seller.convert import get_payment_seller_data
from ...channel.core import get_channel_data
from ...user.convert import get_author_map_data


@Result.shield_exception()
def get_ad_shares(user_id: int) -> Result[list[AdShareDTO], FatalError]:
    repo = injector.get(AdvertiseShareInterface)
    ids_ret = repo.get_ids(FilterOption(user_id=user_id), SortOption(is_asc=False), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    estimated_ret = get_estimated_shares_data(user_id, [o.month for o in objs])
    if estimated_ret.is_err:
        return Result.err(estimated_ret.err_value)

    estimated_objs = estimated_ret.ok_value
    return Result.ok([
        AdShareDTO(month=o.month, amount=o.amount, transfer_amount=o.transfer_amount, is_estimated=o.id == 0, transferred_at=o.transferred_at)
        for o in estimated_objs + objs
    ])


@Result.shield_exception()
def get_ad_share_works(user_id: int, month: date) -> Result[list[AdShareWorkDTO], FatalError]:
    works_ret = get_share_works_data(user_id, month)
    if works_ret.is_err:
        return Result.err(works_ret.err_value)

    return Result.ok(works_ret.ok_value)


@Result.shield_exception()
def get_ad_share_channel(user_id: int, channel_ulid: str) -> Result[AdShareChannelDTO, AccessError]:
    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel_ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.forbidden"))

    share_channel_ret = get_share_channel_data(channel.id)
    if share_channel_ret.is_err:
        return Result.err(share_channel_ret.err_value)

    share_channel = share_channel_ret.ok_value
    view_count_ret = get_channel_view_count_data(channel.id)
    if view_count_ret.is_err:
        return Result.err(view_count_ret.err_value)

    view_count = view_count_ret.ok_value
    is_condition_met = channel.archived_at is None and channel.subscriber_count >= AD_SHARE_SUBSCRIBER_MIN and view_count >= AD_SHARE_VIEW_MIN
    return Result.ok(AdShareChannelDTO(
        subscriber_count=channel.subscriber_count,
        view_count=view_count,
        can_enable=share_channel is None and is_condition_met,
        status=share_status(share_channel),
        started_at=share_channel.started_at if share_channel is not None else None,
    ))


@Result.shield_exception()
def enable_ad_share_channel(user_id: int, channel_ulid: str) -> Result[None, AccessError]:
    obj_ret = get_ad_share_channel(user_id, channel_ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj.status == AdShareStatus.ENABLED:
        return Result.ok(None)

    if obj.status == AdShareStatus.STOPPED:
        log.info("ad share stopped", channel_ulid=channel_ulid)
        return Result.err(ForbiddenError("error.adShareStopped"))

    if not obj.can_enable:
        log.info("ad share condition required", channel_ulid=channel_ulid, subscriber_count=obj.subscriber_count, view_count=obj.view_count)
        return Result.err(ForbiddenError("error.adShareConditionRequired"))

    seller_ret = get_payment_seller_data(user_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None or not seller.is_enabled:
        log.info("seller required", user_id=user_id)
        return Result.err(ForbiddenError("error.sellerNotEnabled"))

    channel_ret = get_channel_data(channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    now = datetime.now(timezone.utc)
    repo = injector.get(AdvertiseShareChannelInterface)
    save_ret = repo.bulk_save([AdvertiseShareChannelData(id=0, channel_id=channel.id, started_at=now, created_at=now)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_monthly_ad_shares(month: date) -> Result[list[AdShareMonthlyDTO], ValidateError]:
    waiting_ret = get_waiting_shares_data()
    if waiting_ret.is_err:
        return Result.err(waiting_ret.err_value)

    new_ret = get_new_shares_data(month)
    if new_ret.is_err:
        return Result.err(new_ret.err_value)

    waiting = waiting_ret.ok_value
    new_objs = new_ret.ok_value
    objs: list[AdvertiseShareData] = waiting + new_objs
    author_map_ret = get_author_map_data([o.user_id for o in objs])
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    dtos: list[AdShareMonthlyDTO] = []
    for obj in objs:
        shares_ret = get_shares_data(FilterOption(user_id=obj.user_id))
        if shares_ret.is_err:
            return Result.err(shares_ret.err_value)

        shares = shares_ret.ok_value
        balance = sum(s.amount - s.transfer_amount for s in shares if s.month < obj.month)
        dtos.append(AdShareMonthlyDTO(
            month=obj.month,
            amount=obj.amount,
            balance=balance,
            transfer_amount=obj.transfer_amount,
            author=author_map[obj.user_id],
        ))

    return Result.ok(dtos)


@Result.shield_exception()
def close_ad_shares(month: date) -> Result[None, ValidateError]:
    return atomic_result(lambda: save_new_shares_data(month))


@Result.shield_exception()
def transfer_ad_shares() -> Result[AdShareTransferDTO, FatalError]:
    objs_ret = get_waiting_shares_data()
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    transferred_count = 0
    for obj in objs:
        transfer_ret = transfer_share_data(obj)
        if transfer_ret.is_err:
            log.error("transfer error", user_id=obj.user_id, month=obj.month, error=transfer_ret.err_value.message)
            continue

        is_transferred = transfer_ret.ok_value
        if is_transferred:
            transferred_count += 1

    return Result.ok(AdShareTransferDTO(transferred_count=transferred_count, waiting_count=len(objs) - transferred_count))


@Result.shield_exception()
def transfer_monthly_ad_shares() -> Result[AdShareTransferDTO, ValidateError]:
    today = localdate()
    if today.day >= AD_SHARE_TRANSFER_DAY:
        close_ret = close_ad_shares(today.replace(day=1) - timedelta(days=1))
        if close_ret.is_err:
            return Result.err(close_ret.err_value)

    ret = transfer_ad_shares()
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(ret.ok_value)

from datetime import date, timedelta
from django.utils.timezone import localdate
from myus.domain.advertise.price import AD_SHARE_TRANSFER_DAY
from myus.domain.advertise.share.data import AdvertiseShareData
from myus.domain.advertise.share.interface import FilterOption
from myus.domain.payment.seller.interface import FilterOption as SellerFilterOption, PageOption as SellerPageOption, SortOption as SellerSortOption, PaymentSellerInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidateError
from myus.utils.functions.transaction import atomic_result
from .convert import get_new_shares_data, get_shares_data, get_waiting_shares_data, save_new_share_channels_data, save_new_shares_data, transfer_share_data
from .dto import AdShareDTO, AdShareTransferDTO
from ...user.convert import get_author_map_data


@Result.shield_exception()
def start_ad_share_channels() -> Result[int, FatalError]:
    repo = injector.get(PaymentSellerInterface)
    ids_ret = repo.get_ids(SellerFilterOption(), SellerSortOption(), SellerPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    sellers_ret = repo.bulk_get(ids)
    if sellers_ret.is_err:
        return Result.err(sellers_ret.err_value)

    sellers = sellers_ret.ok_value
    count = 0
    for seller in sellers:
        save_ret = save_new_share_channels_data(seller.user_id)
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        saved_count = save_ret.ok_value
        count += saved_count

    return Result.ok(count)


@Result.shield_exception()
def get_ad_shares(month: date) -> Result[list[AdShareDTO], ValidateError]:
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
    dtos: list[AdShareDTO] = []
    for obj in objs:
        shares_ret = get_shares_data(FilterOption(user_id=obj.user_id))
        if shares_ret.is_err:
            return Result.err(shares_ret.err_value)

        shares = shares_ret.ok_value
        balance = sum(s.amount - s.transfer_amount for s in shares if s.month < obj.month)
        dtos.append(AdShareDTO(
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

from datetime import date
from myus.domain.advertise.share.data import AdvertiseShareData
from myus.domain.advertise.share.interface import FilterOption
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidateError
from myus.utils.functions.transaction import atomic_result
from .convert import get_new_shares_data, get_shares_data, get_waiting_shares_data, save_new_shares_data, transfer_share_data
from .dto import AdShareDTO, AdShareTransferDTO
from ...user.core import get_user_data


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
    dtos: list[AdShareDTO] = []
    for obj in objs:
        user_ret = get_user_data(user_id=obj.user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        shares_ret = get_shares_data(FilterOption(user_id=obj.user_id))
        if shares_ret.is_err:
            return Result.err(shares_ret.err_value)

        shares = shares_ret.ok_value
        balance = sum(s.amount - s.transfer_amount for s in shares if s.month < obj.month)
        dtos.append(AdShareDTO(
            user_ulid=user.user.ulid if user is not None else "",
            nickname=user.user.nickname if user is not None else "",
            month=obj.month,
            amount=obj.amount,
            balance=balance,
            transfer_amount=obj.transfer_amount,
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

from myus.utils.common.result import CommandError, Result
from myus.utils.functions.transaction import atomic_result
from .convert import save_payout_projection_data


@Result.shield_exception()
def reproject_payouts() -> Result[int, CommandError]:
    return atomic_result(lambda: save_payout_projection_data())

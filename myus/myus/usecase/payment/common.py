from myus.domain.payment.customer.data import PaymentCustomerData
from myus.domain.payment.customer.interface import FilterOption as PaymentCustomerFilterOption, PageOption as PaymentCustomerPageOption, SortOption as PaymentCustomerSortOption, PaymentCustomerInterface
from myus.domain.payment.provider.interface import PaymentInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import PaymentProvider


TAX_RATE = 10
PLATFORM_FEE_RATE = 15
CHECKOUT_PROVIDER = PaymentProvider.STRIPE


def get_payment_repository(provider: PaymentProvider) -> PaymentInterface:
    providers = injector.get(dict[PaymentProvider, PaymentInterface])
    return providers[provider]


@Result.shield_exception()
def save_payment_customer_data(user_id: int, provider: PaymentProvider, external_id: str) -> Result[int, FatalError]:
    repo = injector.get(PaymentCustomerInterface)
    ids_ret = repo.get_ids(PaymentCustomerFilterOption(user_id=user_id, provider=provider.value), PaymentCustomerSortOption(), PaymentCustomerPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        return Result.ok(ids[0])

    save_ret = repo.bulk_save([PaymentCustomerData(id=0, user_id=user_id, external_id=external_id, provider=provider)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_ids = save_ret.ok_value
    return Result.ok(new_ids[0])

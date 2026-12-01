from myus.domain.payment.plan import PLAN_MAP, get_plan
from myus.domain.payment.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.domain.payment.seller.data import PaymentSellerData
from myus.domain.payment.seller.interface import FilterOption as PaymentSellerFilterOption, PageOption as PaymentSellerPageOption, SortOption as PaymentSellerSortOption, PaymentSellerInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, Result
from myus.utils.enum.i18n import Currency
from myus.utils.functions.map import country_currency
from ...user.core import get_user_data


@Result.shield_exception()
def get_payment_seller_data(user_id: int) -> Result[PaymentSellerData | None, FatalError]:
    repo = injector.get(PaymentSellerInterface)
    ids_ret = repo.get_ids(PaymentSellerFilterOption(user_id=user_id), PaymentSellerSortOption(), PaymentSellerPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    sellers_ret = repo.bulk_get(ids)
    if sellers_ret.is_err:
        return Result.err(sellers_ret.err_value)

    sellers = sellers_ret.ok_value
    if len(sellers) == 0:
        return Result.ok(None)

    return Result.ok(sellers[0])


@Result.shield_exception()
def get_seller_currency_data(user_id: int) -> Result[Currency, AccessError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    plan = get_plan(user.user_plan.plan) if user is not None else None
    if user is None or plan is None or not plan.is_paid_content:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.paidContentPlanRequired"))

    seller_ret = get_payment_seller_data(user_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None or not seller.is_enabled:
        log.info("seller not enabled", user_id=user_id)
        return Result.err(ForbiddenError("error.sellerNotEnabled"))

    return Result.ok(country_currency(user.profile.country))


@Result.shield_exception()
def save_payment_seller_data(data: PaymentSellerData) -> Result[None, FatalError]:
    repo = injector.get(PaymentSellerInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_seller_ulid_data(product_code: str) -> Result[str, FatalError]:
    if product_code in PLAN_MAP:
        return Result.ok("")

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(ulid=product_code), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    products_ret = repo.bulk_get(ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    if len(products) == 0:
        log.error("not found", product_code=product_code)
        return Result.err(FatalError("Membership product not found"))

    user_ret = get_user_data(user_id=products[0].seller_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    return Result.ok(user.user.ulid if user is not None else "")


@Result.shield_exception()
def get_product_seller_id_data(product_code: str) -> Result[int, FatalError]:
    if product_code in PLAN_MAP:
        return Result.ok(0)

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(ulid=product_code), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    products_ret = repo.bulk_get(ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    return Result.ok(products[0].seller_id if len(products) > 0 else 0)

from dataclasses import replace
from django.utils.timezone import localdate
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption as AdvertiseFilterOption, PageOption as AdvertisePageOption, SortOption as AdvertiseSortOption
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import NotFoundError, Result, ValidationError, InputError
from myus.utils.enum.advertise import AdStatus, AdType
from myus.domain.advertise.price import AD_CANCEL_DAYS, ad_refund, ad_used_days
from myus.domain.payment.provider.data import CheckoutData, CheckoutResult, CustomerData, MarketplaceData, RedirectUrlsData, RefundFailedData, RefundResult
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import PaymentType, RefundError
from myus.utils.functions.common import create_frontend_url
from ..common import get_payment_repository, CHECKOUT_PROVIDER
from ...advertise.convert import get_ad_price_data
from ...user.core import get_user_data


@Result.shield_exception()
def create_ad_checkout(user_id: int, ad_ulid: str, locale: Locale) -> Result[CheckoutResult, InputError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(AdvertiseFilterOption(ulid=ad_ulid, owner_id=user_id), AdvertiseSortOption(), AdvertisePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ad_ulid=ad_ulid, user_id=user_id)
        return Result.err(NotFoundError("error.adNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.type != AdType.ALL or obj.status != AdStatus.PENDING:
        log.warning("not pending", ad_ulid=ad_ulid, type=obj.type.value, status=obj.status.value)
        return Result.err(ValidationError("error.adAlreadyPaid"))

    price_ret = get_ad_price_data(obj.weeks, obj.format, obj.regions, obj.price.currency)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    ad_price = price_ret.ok_value
    save_ret = repo.bulk_save([replace(obj, price=ad_price.price)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    ad_url = f"{create_frontend_url(locale)}/manage/advertise"
    data = CheckoutData(
        product_code=obj.ulid,
        price_ulid="",
        price_external_id="",
        description=obj.title,
        price=ad_price.price,
        payment_type=PaymentType.ONE_TIME,
        locale=locale,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(success_url=f"{ad_url}?paid={obj.ulid}", cancel_url=ad_url),
        marketplace=MarketplaceData(seller_id="", fee_rate=0),
    )

    payment_repo = get_payment_repository(CHECKOUT_PROVIDER)
    checkout_ret = payment_repo.create_checkout(data)
    if checkout_ret.is_err:
        return Result.err(checkout_ret.err_value)

    checkout = checkout_ret.ok_value
    return Result.ok(checkout)


@Result.shield_exception()
def cancel_ad(user_id: int, ad_ulid: str) -> Result[RefundResult, InputError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(AdvertiseFilterOption(ulid=ad_ulid, owner_id=user_id), AdvertiseSortOption(), AdvertisePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ad_ulid=ad_ulid, user_id=user_id)
        return Result.err(NotFoundError("error.adNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.type != AdType.ALL or obj.status != AdStatus.ACTIVE or obj.transaction_id == 0 or obj.ends_on is None:
        log.info("not cancelable", ad_ulid=ad_ulid, type=obj.type.value, status=obj.status.value, transaction_id=obj.transaction_id)
        return Result.err(ValidationError("error.adCancelExpired"))

    used_days = ad_used_days(obj.weeks, obj.ends_on, localdate())
    if used_days > AD_CANCEL_DAYS:
        log.info("cancel expired", ad_ulid=ad_ulid, used_days=used_days)
        return Result.err(ValidationError("error.adCancelExpired"))

    transaction_repo = injector.get(TransactionInterface)
    transactions_ret = transaction_repo.bulk_get([obj.transaction_id])
    if transactions_ret.is_err:
        return Result.err(transactions_ret.err_value)

    transactions = transactions_ret.ok_value
    if len(transactions) == 0:
        log.error("transaction not found", ad_ulid=ad_ulid, transaction_id=obj.transaction_id)
        return Result.err(NotFoundError("error.adNotFound"))

    refund = ad_refund(obj, used_days)
    if refund.amount <= 0:
        log.info("budget used", ad_ulid=ad_ulid, play_amount=obj.play_amount, click_amount=obj.click_amount)
        return Result.err(ValidationError("error.adCancelUsed"))

    payment_repo = get_payment_repository(CHECKOUT_PROVIDER)
    refund_ret = payment_repo.refund_payment(transactions[0].external_id, refund.amount, f"advertise-cancel-{obj.ulid}")
    if refund_ret.is_err:
        return Result.err(refund_ret.err_value)

    refund_result = refund_ret.ok_value
    if isinstance(refund_result, RefundFailedData):
        if refund_result.error == RefundError.NETWORK_ERROR:
            log.warning("refund result unknown", ad_ulid=ad_ulid)
        return Result.ok(refund_result)

    save_ret = repo.bulk_save([replace(obj, status=AdStatus.CANCELED)])
    if save_ret.is_err:
        log.error("refunded but not canceled", ad_ulid=ad_ulid, error=str(save_ret.err_value))
        return Result.err(save_ret.err_value)

    log.info("canceled", ad_ulid=ad_ulid, used_days=used_days, refund=refund.amount)
    return Result.ok(refund_result)

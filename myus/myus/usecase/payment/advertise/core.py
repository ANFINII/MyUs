from dataclasses import replace
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption as AdvertiseFilterOption, PageOption as AdvertisePageOption, SortOption as AdvertiseSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import NotFoundError, Result, ValidationError, InputError
from myus.utils.enum.advertise import AdStatus, AdType
from myus.domain.payment.provider.data import CheckoutData, CheckoutResult, CustomerData, MarketplaceData, RedirectUrlsData
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import PaymentType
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
        group=obj.ulid,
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

from django.utils.timezone import localdate
from myus.domain.media.chat.data import ChatData
from myus.domain.payment.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import NotFoundError, Result, ValidationError, InputError
from myus.domain.payment.data import MoneyData
from myus.domain.payment.provider.data import CheckoutData, CheckoutResult, CustomerData, MarketplaceData, RedirectUrlsData
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import PaymentType
from myus.utils.functions.common import create_frontend_url
from myus.utils.functions.map import product_media_type
from .convert import get_purchase_ids_data
from ..common import PLATFORM_FEE_RATE, get_payment_repository
from ..seller.convert import get_payment_seller_data
from ...media.common import get_media_repository
from ...user.core import get_user_data


@Result.shield_exception()
def create_product_checkout(user_id: int, product_ulid: str, locale: Locale) -> Result[CheckoutResult, InputError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(ulid=product_ulid), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not paid content", product_ulid=product_ulid)
        return Result.err(ValidationError("error.notForSale"))

    products_ret = repo.bulk_get(ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    product = products[0]
    media_type = product_media_type(product.type)
    if media_type is None:
        log.warning("not media product", product_ulid=product_ulid)
        return Result.err(ValidationError("error.notForSale"))

    media_repo = get_media_repository(media_type)
    objs_ret = media_repo.bulk_get([product.object_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0 or not objs[0].is_published:
        log.info("not found", product_ulid=product_ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    obj = objs[0]
    if product.seller_id == user_id:
        log.warning("own content", product_ulid=product_ulid, user_id=user_id)
        return Result.err(ValidationError("error.purchaseSelf"))

    if isinstance(obj, ChatData) and obj.sale_ends_on is not None and localdate() > obj.sale_ends_on:
        log.info("sale closed", product_ulid=product_ulid)
        return Result.err(ValidationError("error.saleClosed"))

    purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) > 0:
        log.warning("already purchased", product_ulid=product_ulid, user_id=user_id)
        return Result.err(ValidationError("error.purchased"))

    seller_ret = get_payment_seller_data(product.seller_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None or not seller.is_enabled:
        log.warning("seller not enabled", product_ulid=product_ulid, seller_id=product.seller_id)
        return Result.err(ValidationError("error.sellerNotReady"))

    media_url = f"{create_frontend_url(locale)}/media/{media_type.value.lower()}/{obj.ulid}"
    data = CheckoutData(
        product_code=product.ulid,
        description=obj.title,
        price=product.price,
        payment_type=PaymentType.ONE_TIME,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(success_url=media_url, cancel_url=media_url),
        marketplace=MarketplaceData(seller_id=seller.external_id, application_fee=MoneyData(amount=product.price.amount * PLATFORM_FEE_RATE // 100, currency=product.price.currency)),
        locale=locale,
    )

    payment_repo = get_payment_repository(seller.provider)
    checkout_ret = payment_repo.create_checkout(data)
    if checkout_ret.is_err:
        return Result.err(checkout_ret.err_value)

    checkout = checkout_ret.ok_value
    return Result.ok(checkout)

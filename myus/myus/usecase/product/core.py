from django.utils.timezone import localdate
from myus.domain.media.chat.data import ChatData
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import NotFoundError, Result, ValidationError, InputError
from myus.domain.payment.data import MoneyData
from myus.domain.payment.provider.data import CheckoutData, CheckoutResult, CustomerData, MarketplaceData, RedirectUrlsData
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import PaymentType, ProductStatus
from myus.utils.functions.common import create_frontend_url
from myus.utils.functions.map import product_media_type
from .convert import get_purchase_ids_data
from ..media.common import get_media_repository
from ..payment.common import PLATFORM_FEE_RATE, get_payment_repository
from ..payment.membership.convert import get_channel_member_data
from ..payment.seller.convert import get_payment_seller_data
from ..user.core import get_user_data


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

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.status != ProductStatus.ON_SALE:
        log.info("sale stopped", product_ulid=product_ulid)
        return Result.err(ValidationError("error.saleClosed"))

    media_type = product_media_type(obj.type)
    if media_type is None:
        log.warning("not media product", product_ulid=product_ulid)
        return Result.err(ValidationError("error.notForSale"))

    media_repo = get_media_repository(media_type)
    medias_ret = media_repo.bulk_get([obj.items[0].object_id])
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if len(medias) == 0 or not medias[0].is_published:
        log.info("not found", product_ulid=product_ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    media = medias[0]
    if media.channel.owner.banned_at is not None:
        log.info("owner banned", product_ulid=product_ulid, owner_id=media.channel.owner.id)
        return Result.err(ValidationError("error.saleClosed"))

    if obj.owner_id == user_id:
        log.warning("own content", product_ulid=product_ulid, user_id=user_id)
        return Result.err(ValidationError("error.purchaseSelf"))

    if media.is_limited:
        member_ret = get_channel_member_data(media.channel, user_id)
        if member_ret.is_err:
            return Result.err(member_ret.err_value)

        is_member = member_ret.ok_value
        if not is_member:
            log.info("not member", product_ulid=product_ulid, user_id=user_id)
            return Result.err(ValidationError("error.membersOnly"))

    if isinstance(media, ChatData) and media.sale_ends_on is not None and localdate() > media.sale_ends_on:
        log.info("sale closed", product_ulid=product_ulid)
        return Result.err(ValidationError("error.saleClosed"))

    purchase_ids_ret = get_purchase_ids_data([obj.id], user_id)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) > 0:
        log.warning("already purchased", product_ulid=product_ulid, user_id=user_id)
        return Result.err(ValidationError("error.purchased"))

    seller_ret = get_payment_seller_data(obj.owner_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if seller is None or not seller.is_enabled:
        log.warning("seller not enabled", product_ulid=product_ulid, owner_id=obj.owner_id)
        return Result.err(ValidationError("error.sellerNotReady"))

    media_url = f"{create_frontend_url(locale)}/media/{media_type.value.lower()}/{media.ulid}"
    data = CheckoutData(
        product_code=obj.ulid,
        price_ulid=obj.price.ulid,
        price_external_id="",
        description=media.title,
        price=MoneyData(amount=obj.price.amount, currency=obj.price.currency),
        payment_type=PaymentType.ONE_TIME,
        locale=locale,
        customer=CustomerData(user_ulid=user.user.ulid, email=user.user.email),
        redirect=RedirectUrlsData(success_url=media_url, cancel_url=media_url),
        marketplace=MarketplaceData(seller_id=seller.external_id, application_fee=MoneyData(amount=obj.price.amount * PLATFORM_FEE_RATE // 100, currency=obj.price.currency)),
    )

    payment_repo = get_payment_repository(seller.provider)
    checkout_ret = payment_repo.create_checkout(data)
    if checkout_ret.is_err:
        return Result.err(checkout_ret.err_value)

    checkout = checkout_ret.ok_value
    return Result.ok(checkout)

from datetime import datetime
from myus.domain.payment.purchase.data import PurchaseData
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.payment.transaction.state import CapturedTransaction, RefundedTransaction, TransactionState
from myus.domain.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from myus.utils.functions.file import create_thumbnail_url
from myus.utils.functions.map import product_media_type
from typing import assert_never
from .dto import PaymentPurchaseDTO
from ...analytics.common import get_analytics_media_map_data
from ...product.convert import find_price, get_price_data, get_product_by_ulid_data


@Result.shield_exception()
def get_purchase_dto_data(objs: list[PurchaseData]) -> Result[list[tuple[PurchaseData, PaymentPurchaseDTO]], FatalError]:
    product_repo = injector.get(ProductInterface)
    products_ret = product_repo.bulk_get(list({o.product_id for o in objs}))
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    product_map = {p.id: p for p in products}
    objects: list[tuple[MediaType, int]] = []
    for p in products:
        media_type = product_media_type(p.type)
        if media_type is not None and len(p.items) > 0:
            objects.append((media_type, p.items[0].object_id))

    media_map_ret = get_analytics_media_map_data(objects)
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    purchases: list[tuple[PurchaseData, PaymentPurchaseDTO]] = []
    for obj in objs:
        product = product_map.get(obj.product_id)
        if product is None:
            log.error("not found", product_id=obj.product_id)
            continue

        media_type = product_media_type(product.type)
        if media_type is None or len(product.items) == 0:
            continue

        media = media_map.get((media_type, product.items[0].object_id))
        price = find_price(product, obj.price_id)
        if media is None or price is None:
            log.error("not found", purchase_id=obj.id, product_id=product.id)
            continue

        purchases.append((obj, PaymentPurchaseDTO(media_type=media_type, ulid=media.ulid, title=media.title, thumbnail=create_thumbnail_url(media.thumbnail), currency=price.currency, amount=price.amount, expires_at=obj.expires_at, created_at=obj.created_at, channel=media.channel)))

    return Result.ok(purchases)


@Result.shield_exception()
def save_purchase_state_data(state: TransactionState, transaction_id: int, user_id: int) -> Result[None, FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(transaction_id=transaction_id), PurchaseSortOption(), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    match state:
        case RefundedTransaction():
            delete_ret = repo.bulk_delete(ids)
            if delete_ret.is_err:
                return Result.err(delete_ret.err_value)

            return Result.ok(None)
        case CapturedTransaction():
            pass
        case _:
            assert_never(state)

    detail = state.detail
    if len(detail.subscription_external_id) > 0 or len(detail.product_code) == 0:
        return Result.ok(None)

    product_ret = get_product_by_ulid_data(detail.product_code)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        log.error("not found", external_id=detail.external_id, product_code=detail.product_code)
        return Result.ok(None)

    price_ret = get_price_data(detail.price_ulid)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    price = price_ret.ok_value
    if price is None:
        log.error("not found", external_id=detail.external_id, price_ulid=detail.price_ulid)
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0] if len(objs) > 0 else None
    data = PurchaseData(
        id=obj.id if obj is not None else 0,
        user_id=user_id,
        product_id=product.id,
        price_id=price.id,
        transaction_id=transaction_id,
        expires_at=detail.expires_at,
        created_at=obj.created_at if obj is not None else datetime.min,
    )
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)

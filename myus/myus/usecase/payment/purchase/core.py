from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from myus.utils.functions.common import create_url
from myus.utils.functions.map import product_media_type
from .dto import PaymentPurchaseDTO
from ...analytics.core import get_analytics_media_map_data
from ...product.convert import find_price


@Result.shield_exception()
def get_purchases(user_id: int) -> Result[list[PaymentPurchaseDTO], FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(user_id=user_id), PurchaseSortOption(is_asc=False), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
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
    purchases: list[PaymentPurchaseDTO] = []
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

        purchases.append(PaymentPurchaseDTO(media_type=media_type, ulid=media.ulid, title=media.title, thumbnail=create_url(media.thumbnail), channel_name=media.channel.name, currency=price.currency, amount=price.amount, expires_at=obj.expires_at, created_at=obj.created_at))

    return Result.ok(purchases)

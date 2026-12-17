from datetime import date
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.domain.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.enum.payment import ProductItemType, ProductType, ProductStatus
from ...collection.series.convert import delete_series_media_data
from ...metadata.relation.convert import delete_media_relation_data
from ....analytics.convert import delete_analytics_data, save_analytics_data
from ....notification.convert import delete_notification_data
from ....product.convert import delete_products_data, extend_chat_purchase_data, save_product_data


@Result.shield_exception()
def create_chat_data(data: ChatData, price: PriceData | None) -> Result[int, FatalError]:
    repo = injector.get(ChatInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    if price is not None:
        product_repo = injector.get(ProductInterface)
        product = ProductData(id=0, ulid="", owner_id=data.channel.owner.id, type=ProductType.CHAT, name="", description="", perks=[], status=ProductStatus.ON_SALE, items=[ProductItemData(object_type=ProductItemType.CHAT, object_id=new_ids[0])], price=price, past_prices=[])
        product_ret = product_repo.bulk_save([product])
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

    return Result.ok(new_ids[0])


@Result.shield_exception()
def save_chat_data(data: ChatData, product: ProductData | None, extend_period: date | None) -> Result[list[int], FatalError]:
    repo = injector.get(ChatInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    analytics_ret = save_analytics_data(AnalyticsObjectType.CHAT, data.id, data.category.id, data.published_at)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)


    product_ret = save_product_data(product) if product is not None else delete_products_data(ProductType.CHAT, [data.id])
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    if product is None or extend_period is None or data.ends_on is None:
        return Result.ok([])

    extend_ret = extend_chat_purchase_data(product.id, extend_period, data.ends_on)
    if extend_ret.is_err:
        return Result.err(extend_ret.err_value)

    user_ids = extend_ret.ok_value
    return Result.ok(user_ids)


@Result.shield_exception()
def delete_chat_data(ids: list[int], reply_ids: list[int]) -> Result[None, FatalError]:
    product_ret = delete_products_data(ProductType.CHAT, ids)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    repo = injector.get(ChatInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    analytics_ret = delete_analytics_data(AnalyticsObjectType.CHAT, ids)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    chat_notification_ret = delete_notification_data(NotificationObjectType.CHAT, ids)
    if chat_notification_ret.is_err:
        return Result.err(chat_notification_ret.err_value)

    message_notification_ret = delete_notification_data(NotificationObjectType.MESSAGE, reply_ids)
    if message_notification_ret.is_err:
        return Result.err(message_notification_ret.err_value)

    series_ret = delete_series_media_data(MediaType.CHAT, ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    relation_ret = delete_media_relation_data(MediaType.CHAT, ids)
    if relation_ret.is_err:
        return Result.err(relation_ret.err_value)

    return Result.ok(None)

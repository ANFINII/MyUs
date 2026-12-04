from myus.domain.media.blog.data import BlogData
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.payment.price.data import PriceData
from myus.domain.payment.product.data import ProductData, ProductItemData
from myus.domain.payment.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType
from myus.utils.enum.media import CommentTypeNo, MediaType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.enum.payment import ProductItemType, ProductType, ProductStatus
from ...collection.series.convert import delete_series_media_data
from ...interaction.comment.convert import delete_comments_data
from ...metadata.relation.convert import delete_media_relation_data
from ....analytics.convert import delete_analytics_data, save_analytics_data
from ....notification.convert import delete_notification_data
from ....payment.product.convert import delete_products_data, save_product_data


@Result.shield_exception()
def create_blog_data(data: BlogData, price: PriceData | None) -> Result[int, FatalError]:
    repo = injector.get(BlogInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    if price is not None:
        product_repo = injector.get(ProductInterface)
        product = ProductData(id=0, ulid="", owner_id=data.channel.owner.id, type=ProductType.BLOG, name="", status=ProductStatus.ON_SALE, price=price, items=[ProductItemData(object_type=ProductItemType.BLOG, object_id=new_ids[0])])
        product_ret = product_repo.bulk_save([product])
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

    return Result.ok(new_ids[0])


@Result.shield_exception()
def save_blog_data(data: BlogData, product: ProductData | None) -> Result[None, FatalError]:
    repo = injector.get(BlogInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    analytics_ret = save_analytics_data(AnalyticsObjectType.BLOG, data.id, data.category.id, data.published_at)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)


    product_ret = save_product_data(product) if product is not None else delete_products_data(ProductType.BLOG, [data.id])
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_blog_data(ids: list[int]) -> Result[None, FatalError]:
    product_ret = delete_products_data(ProductType.BLOG, ids)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    repo = injector.get(BlogInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    analytics_ret = delete_analytics_data(AnalyticsObjectType.BLOG, ids)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.BLOG, ids)
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    comment_ret = delete_comments_data(CommentTypeNo.BLOG, ids)
    if comment_ret.is_err:
        return Result.err(comment_ret.err_value)

    series_ret = delete_series_media_data(MediaType.BLOG, ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    relation_ret = delete_media_relation_data(MediaType.BLOG, ids)
    if relation_ret.is_err:
        return Result.err(relation_ret.err_value)

    return Result.ok(None)

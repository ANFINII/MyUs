from myus.domain.media.picture.data import PictureData
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.payment.product.data import ProductData
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import CommentTypeNo, MediaType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.enum.payment import ProductType
from ...media.collection.series.convert import delete_series_media_data
from ...media.interaction.comment.convert import delete_comments_data
from ...media.metadata.relation.convert import delete_media_relation_data
from ...notification.convert import delete_notification_data
from ...payment.product.convert import delete_products_data, save_product_data


@Result.shield_exception()
def save_picture_data(data: PictureData, product: ProductData | None) -> Result[None, FatalError]:
    repo = injector.get(PictureInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)


    product_ret = save_product_data(product) if product is not None else delete_products_data(ProductType.PICTURE, [data.id])
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_picture_data(ids: list[int]) -> Result[None, FatalError]:
    product_ret = delete_products_data(ProductType.PICTURE, ids)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    repo = injector.get(PictureInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.PICTURE, ids)
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    comment_ret = delete_comments_data(CommentTypeNo.PICTURE, ids)
    if comment_ret.is_err:
        return Result.err(comment_ret.err_value)

    series_ret = delete_series_media_data(MediaType.PICTURE, ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    relation_ret = delete_media_relation_data(MediaType.PICTURE, ids)
    if relation_ret.is_err:
        return Result.err(relation_ret.err_value)

    return Result.ok(None)

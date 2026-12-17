from ninja import UploadedFile
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.audio.validation import HIRES_LONG_SECONDS
from myus.domain.payment.plan import get_plan
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.domain.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, Result, WriteError
from myus.utils.enum.analytics import AnalyticsObjectType
from myus.utils.enum.media import CommentTypeNo, MediaType
from myus.utils.enum.notification import NotificationObjectType
from myus.utils.enum.payment import ProductItemType, ProductType, ProductStatus
from myus.utils.enum.upload import MediaUpload
from myus.utils.functions.convert.audio_converter import probe_audio
from myus.utils.functions.media import probe_upload, save_upload
from ...collection.series.convert import delete_series_media_data
from ...interaction.comment.convert import delete_comments_data
from ...metadata.relation.convert import delete_media_relation_data
from ....analytics.convert import delete_analytics_data, save_analytics_data
from ....notification.convert import delete_notification_data
from ....product.convert import delete_products_data, save_product_data
from ....user.core import get_user_data


@Result.shield_exception()
def create_audio_data(data: AudioData, price: PriceData | None) -> Result[int, FatalError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    if price is not None:
        product_repo = injector.get(ProductInterface)
        product = ProductData(id=0, ulid="", owner_id=data.channel.owner.id, type=ProductType.HIRES, name="", description="", perks=[], status=ProductStatus.ON_SALE, items=[ProductItemData(object_type=ProductItemType.AUDIO, object_id=new_ids[0])], price=price, past_prices=[])
        product_ret = product_repo.bulk_save([product])
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

    return Result.ok(new_ids[0])


@Result.shield_exception()
def create_hires_data(user_id: int, channel_ulid: str, current: HiresData | None, hires: UploadedFile) -> Result[HiresData, WriteError]:
    audio = probe_upload(hires, probe_audio)
    if audio.duration >= HIRES_LONG_SECONDS:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        plan = get_plan(user.user_plan.plan) if user is not None else None
        if plan is None or not plan.is_long_hires:
            log.info("plan required", user_id=user_id, duration=audio.duration)
            return Result.err(ForbiddenError("error.hiresLongPlanRequired"))

    path = save_upload(hires, MediaUpload.HIRES, channel_ulid)
    return Result.ok(HiresData(id=current.id if current is not None else 0, file=path, sample_rate=audio.sample_rate, bit_depth=audio.bit_depth))


@Result.shield_exception()
def save_audio_data(data: AudioData, product: ProductData | None) -> Result[None, FatalError]:
    repo = injector.get(AudioInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    analytics_ret = save_analytics_data(AnalyticsObjectType.AUDIO, data.id, data.category.id, data.published_at)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    product_ret = save_product_data(product) if product is not None else delete_products_data(ProductType.HIRES, [data.id])
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_audio_data(ids: list[int]) -> Result[None, FatalError]:
    product_ret = delete_products_data(ProductType.HIRES, ids)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    repo = injector.get(AudioInterface)
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    analytics_ret = delete_analytics_data(AnalyticsObjectType.AUDIO, ids)
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    notification_ret = delete_notification_data(NotificationObjectType.AUDIO, ids)
    if notification_ret.is_err:
        return Result.err(notification_ret.err_value)

    comment_ret = delete_comments_data(CommentTypeNo.AUDIO, ids)
    if comment_ret.is_err:
        return Result.err(comment_ret.err_value)

    series_ret = delete_series_media_data(MediaType.AUDIO, ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    relation_ret = delete_media_relation_data(MediaType.AUDIO, ids)
    if relation_ret.is_err:
        return Result.err(relation_ret.err_value)

    return Result.ok(None)

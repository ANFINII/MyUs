from dataclasses import replace
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.audio.validation import HIRES_LONG_SECONDS
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import update_published_at
from myus.domain.payment.data import Money
from myus.domain.payment.plan import get_plan
from myus.domain.payment.product.data import ProductData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, InputError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.media import EncodeStatus
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.convert.audio_converter import probe_audio
from myus.utils.functions.media import probe_upload, save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import save_audio_data, save_hires_data, delete_audio_data, delete_hires_data
from ...media.main.audio.dto import AudioUpdateDTO
from ...media.metadata.category.convert import get_category_data
from ...notification.convert import create_publish_notification_data
from ...payment.product.convert import get_product_data, get_product_purchase_ids_data
from ...payment.seller.convert import get_seller_currency_data
from ...user.core import get_user_data


@Result.shield_exception()
def get_manage_audios(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[AudioData], int], FatalError]:
    repo = injector.get(AudioInterface)
    filter = FilterOption(search=search, owner_id=user_id, channel_ulid=channel_ulid)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, SortOption(), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value

    data = [replace(o, image=create_url(o.image), audio=create_url(o.audio)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_manage_audio(user_id: int, ulid: str) -> Result[tuple[AudioData, ProductData | None], FindError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    product_ret = get_product_data(ProductType.HIRES, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    return Result.ok((replace(obj, image=create_url(obj.image), audio=create_url(obj.audio)), product))


@Result.shield_exception()
def update_manage_audio(user_id: int, ulid: str, input: AudioUpdateDTO, image: UploadedFile | None = None, audio: UploadedFile | None = None) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(image, ImageUpload.AUDIO), (audio, MediaUpload.AUDIO)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ulid=ulid)
        return Result.err(NotFoundError("error.saveFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    owner_id = obj.channel.owner.id
    if owner_id != user_id:
        log.error("owner mismatch", ulid=ulid, user_id=user_id, owner_id=owner_id)
        return Result.err(ForbiddenError("error.saveFailed"))

    published_at_ret = update_published_at(obj.published_at, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    published_at = published_at_ret.ok_value

    update_data = replace(obj, title=input.title, content=input.content, lyric=input.lyric, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if image is not None:
        update_data = replace(update_data, image=save_upload(image, ImageUpload.AUDIO, obj.channel.ulid))
    if audio is not None:
        update_data = replace(update_data, audio=save_upload(audio, MediaUpload.AUDIO, obj.channel.ulid), gain=0.0, encode_status=EncodeStatus.ENCODING)
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    save_ret = atomic_result(lambda: save_audio_data(replace(update_data, category=category_data)))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if not obj.is_published and input.is_published and obj.encode_status == EncodeStatus.DONE:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.AUDIO, obj.id, NotificationObjectType.AUDIO)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_audio(user_id: int, ulids: list[str]) -> Result[None, InputError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption(limit=len(ulids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    delete_ids = ids_ret.ok_value
    if len(delete_ids) != len(set(ulids)):
        log.warning("not found or owner mismatch", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    purchase_ids_ret = get_product_purchase_ids_data(ProductType.HIRES, delete_ids)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) > 0:
        log.warning("purchased", ulids=ulids, user_id=user_id)
        return Result.err(ValidationError("error.deletePurchased"))

    delete_ret = atomic_result(lambda: delete_audio_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_manage_hires(user_id: int, ulid: str, price: int, hires: UploadedFile | None = None) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(hires, MediaUpload.HIRES)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ulid=ulid)
        return Result.err(NotFoundError("error.saveFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    owner_id = obj.channel.owner.id
    if owner_id != user_id:
        log.error("owner mismatch", ulid=ulid, user_id=user_id, owner_id=owner_id)
        return Result.err(ForbiddenError("error.saveFailed"))

    currency_ret = get_seller_currency_data(user_id)
    if currency_ret.is_err:
        return Result.err(currency_ret.err_value)

    currency = currency_ret.ok_value
    current = obj.hires
    product_ret = get_product_data(ProductType.HIRES, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if hires is None:
        if current is None:
            log.error("hires required", ulid=ulid)
            return Result.err(FatalError("hires required"))

        save_data = current
    else:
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

        path = save_upload(hires, MediaUpload.HIRES, obj.channel.ulid)
        save_data = HiresData(
            id=current.id if current is not None else 0,
            file=path,
            sample_rate=audio.sample_rate,
            bit_depth=audio.bit_depth,
        )

    save_product = ProductData(
        id=product.id if product is not None else 0,
        ulid=product.ulid if product is not None else "",
        seller_id=user_id,
        type=ProductType.HIRES,
        object_id=obj.id,
        price=Money(amount=price, currency=currency),
    )
    save_ret = atomic_result(lambda: save_hires_data(replace(obj, hires=save_data), save_product))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_hires(user_id: int, ulid: str) -> Result[None, InputError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found or owner mismatch", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.hires is None:
        return Result.ok(None)

    purchase_ids_ret = get_product_purchase_ids_data(ProductType.HIRES, [obj.id])
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) > 0:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.saleStopPurchased"))

    delete_ret = atomic_result(lambda: delete_hires_data(obj))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

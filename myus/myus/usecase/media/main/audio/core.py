from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import validate_published_at
from myus.domain.product.data import PriceData, ProductData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, WriteError, InputError, ValidationError
from myus.utils.constants.upload import ZipFileData
from myus.utils.enum.media import CommentType, EncodeStatus, MediaColumn, MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType, ProductStatus, SaleStatus
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.encoder import start_encoder
from myus.utils.functions.file import create_download_url, create_stream_url, create_zip, file_extension, private_storage, safe_filename, delete_stored_files, public_storage, delete_thumbnails, create_thumbnail_url
from myus.utils.functions.map import comment_type_no_map
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_audio_data, create_hires_data, save_audio_data, delete_audio_data
from .dto import AudioCreateDTO, AudioDetailDTO, AudioUpdateDTO
from ...collection.series.convert import get_media_series_data
from ...common import media_filter_option, media_sort_option, media_sort_type, get_media_user_data, create_price_data, media_product_data
from ...dto import MediaFilterDTO, MediaCreateDTO
from ...interaction.comment.convert import get_comments_data
from ...metadata.category.convert import get_category_data
from ....channel.core import get_channel_data
from ....notification.convert import create_publish_notification_data
from ....payment.membership.convert import get_channel_member_data, check_limited_data
from ....product.convert import convert_sale_product, get_product_data, get_product_purchase_ids_data, get_purchase_ids_data, get_purchased_object_ids_data


@Result.shield_exception()
def create_audio(user_id: int, input: AudioCreateDTO, audio: UploadedFile, thumbnail: UploadedFile, hires: UploadedFile | None = None) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(None, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(audio, MediaUpload.AUDIO), (thumbnail, ImageUpload.AUDIO), (hires, MediaUpload.HIRES)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    if input.is_limited:
        limited_ret = check_limited_data(user_id, channel)
        if limited_ret.is_err:
            return Result.err(limited_ret.err_value)

    price: PriceData | None = None
    hires_data: HiresData | None = None
    if input.price > 0:
        if hires is None:
            log.warning("hires required", user_id=user_id)
            return Result.err(ValidationError("error.hiresInvalid"))

        price_ret = create_price_data(user_id, input.price)
        if price_ret.is_err:
            return Result.err(price_ret.err_value)

        price = price_ret.ok_value
        hires_ret = create_hires_data(user_id, channel.ulid, None, hires)
        if hires_ret.is_err:
            return Result.err(hires_ret.err_value)

        hires_data = hires_ret.ok_value

    audio_path = save_upload(audio, MediaUpload.AUDIO, channel.ulid)
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = AudioData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        lyric=input.lyric,
        thumbnail=save_upload(thumbnail, ImageUpload.AUDIO, channel.ulid),
        audio=audio_path,
        gain=0.0,
        encode_status=EncodeStatus.ENCODING,
        view_count=0,
        like_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category_data,
        hashtags=[],
        hires=hires_data,
    )

    repo = injector.get(AudioInterface)
    create_ret = atomic_result(lambda: create_audio_data(new_data, price))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    start_encoder()

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def get_audios(id: int = 0, owner_id: int = 0, channel_id: int = 0, user_id: int | None = None, media_ids: list[int] | None = None, search: str = "", sort: MediaSort = MediaSort.RECOMMEND, limit: int = MEDIA_PAGE_SIZE, offset: int = 0, input: MediaFilterDTO | None = None) -> Result[tuple[list[AudioData], int], FatalError]:
    repo = injector.get(AudioInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = media_filter_option(FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_trending=sort == MediaSort.TRENDING), input)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, SortOption(sort_type=media_sort_type(sort), user_id=user_id), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if media_ids is not None:
        id_set = set(ids)
        ids = [i for i in media_ids if i in id_set]

    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    data = [replace(o, thumbnail=create_thumbnail_url(o.thumbnail), audio=create_url(o.audio)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_member_audio_ulids(user_id: int | None, objs: list[AudioData]) -> Result[list[str], FatalError]:
    member_by_channel: dict[int, bool] = {}
    for m in objs:
        if m.is_limited and m.channel.id not in member_by_channel:
            member_ret = get_channel_member_data(m.channel, user_id)
            if member_ret.is_err:
                return Result.err(member_ret.err_value)

            member_by_channel[m.channel.id] = member_ret.ok_value

    return Result.ok([m.ulid for m in objs if m.is_limited and member_by_channel[m.channel.id]])


@Result.shield_exception()
def get_audio_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[AudioDetailDTO, FindError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=is_published), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]

    type_no = comment_type_no_map(CommentType.AUDIO)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    media_user_ret = get_media_user_data(MediaType.AUDIO, obj.id, obj.channel, user_id)
    if media_user_ret.is_err:
        return Result.err(media_user_ret.err_value)

    media_user = media_user_ret.ok_value
    is_shown = not obj.is_limited or media_user.is_member
    series_ret = get_media_series_data(MediaType.AUDIO, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.HIRES, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_purchased = False
    if user_id is not None and product is not None and user_id != obj.channel.owner.id:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    data = AudioDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        lyric=obj.lyric if is_shown else "",
        thumbnail=create_url(obj.thumbnail),
        audio=create_url(obj.audio) if is_shown else "",
        gain=obj.gain,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        category=obj.category,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        comments=comments,
        hires=obj.hires,
        product=convert_sale_product(product, obj.channel.owner.banned_at),
    )

    return Result.ok(data)


@Result.shield_exception()
def get_hires_ulids(user_id: int) -> Result[list[str], FatalError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(owner_id=user_id), SortOption(), PageOption(limit=0))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    purchased_ids_ret = get_purchased_object_ids_data(ProductType.HIRES, user_id)
    if purchased_ids_ret.is_err:
        return Result.err(purchased_ids_ret.err_value)

    own_ids = ids_ret.ok_value
    purchased_ids = purchased_ids_ret.ok_value
    objs_ret = repo.bulk_get(list(dict.fromkeys([*own_ids, *purchased_ids])))
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok([o.ulid for o in objs if o.hires is not None])


@Result.shield_exception()
def get_hires_url(user_id: int, ulid: str, is_stream: bool) -> Result[str, AccessError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    hires = obj.hires
    if hires is None:
        log.info("hires not found", ulid=ulid)
        return Result.err(NotFoundError("error.hiresNotFound"))

    if obj.is_limited:
        member_ret = get_channel_member_data(obj.channel, user_id)
        if member_ret.is_err:
            return Result.err(member_ret.err_value)

        is_member = member_ret.ok_value
        if not is_member:
            log.warning("not member", ulid=ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.membersOnly"))

    if user_id != obj.channel.owner.id:
        purchase_ids_ret = get_product_purchase_ids_data(ProductType.HIRES, [obj.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        if len(purchase_ids) == 0:
            log.warning("not purchased", ulid=ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.hiresNotPurchased"))

    storage = private_storage()
    if is_stream:
        return Result.ok(create_stream_url(storage, hires.file))

    files = [ZipFileData(storage=storage, path=hires.file, name=f"{safe_filename(obj.title)}{file_extension(hires.file)}")]
    if obj.thumbnail:
        files.append(ZipFileData(storage=public_storage(), path=obj.thumbnail, name=f"jacket{file_extension(obj.thumbnail)}"))
    return Result.ok(create_download_url(storage, create_zip(storage, obj.title, files)))


@Result.shield_exception()
def get_audios_me(user_id: int, search: str, channel_ulid: str = "", category_ulid: str = "", is_limited: bool | None = None, is_published: bool | None = None, column: MediaColumn | None = None, is_asc: bool = False, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[AudioData], int], FatalError]:
    repo = injector.get(AudioInterface)
    filter = FilterOption(search=search, owner_id=user_id, channel_ulid=channel_ulid, category_ulid=category_ulid, is_limited=is_limited, is_published_setting=is_published)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, media_sort_option(column, is_asc), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value

    data = [replace(o, thumbnail=create_thumbnail_url(o.thumbnail), audio=create_url(o.audio)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_audio_me(user_id: int, ulid: str) -> Result[tuple[AudioData, ProductData | None], FindError]:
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
    return Result.ok((replace(obj, thumbnail=create_url(obj.thumbnail), audio=create_url(obj.audio)), product))


@Result.shield_exception()
def update_audio(user_id: int, ulid: str, input: AudioUpdateDTO, thumbnail: UploadedFile | None = None, audio: UploadedFile | None = None, hires: UploadedFile | None = None) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(thumbnail, ImageUpload.AUDIO), (audio, MediaUpload.AUDIO), (hires, MediaUpload.HIRES)])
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

    if input.is_limited and not obj.is_limited:
        limited_ret = check_limited_data(user_id, obj.channel)
        if limited_ret.is_err:
            return Result.err(limited_ret.err_value)

    published_at_ret = validate_published_at(obj.published_at, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    published_at = published_at_ret.ok_value

    product_ret = get_product_data(ProductType.HIRES, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_sale = input.sale_status != SaleStatus.FREE
    status = ProductStatus.STOPPED if input.sale_status == SaleStatus.STOPPED else ProductStatus.ON_SALE
    hires_data = obj.hires
    save_product: ProductData | None = None
    if is_sale:
        if hires is None and obj.hires is None:
            log.warning("hires required", ulid=ulid, user_id=user_id)
            return Result.err(ValidationError("error.hiresInvalid"))

        if hires is not None:
            hires_ret = create_hires_data(user_id, obj.channel.ulid, obj.hires, hires)
            if hires_ret.is_err:
                return Result.err(hires_ret.err_value)

            hires_data = hires_ret.ok_value

        save_product = replace(product, status=status) if product is not None else None
        is_price_changed = product is None or input.price != product.price.amount
        if is_price_changed:
            price_ret = create_price_data(user_id, input.price)
            if price_ret.is_err:
                return Result.err(price_ret.err_value)

            price = price_ret.ok_value
            save_product = media_product_data(product, user_id, ProductType.HIRES, obj.id, status, price)
    else:
        hires_data = None
        if product is not None:
            purchase_ids_ret = get_purchase_ids_data([product.id])
            if purchase_ids_ret.is_err:
                return Result.err(purchase_ids_ret.err_value)

            purchase_ids = purchase_ids_ret.ok_value
            if len(purchase_ids) > 0:
                log.warning("purchased", ulid=ulid, user_id=user_id)
                return Result.err(ValidationError("error.saleStopPurchased"))

    update_data = replace(obj, title=input.title, content=input.content, lyric=input.lyric, hires=hires_data, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if thumbnail is not None:
        update_data = replace(update_data, thumbnail=save_upload(thumbnail, ImageUpload.AUDIO, obj.channel.ulid))
    if audio is not None:
        update_data = replace(update_data, audio=save_upload(audio, MediaUpload.AUDIO, obj.channel.ulid), gain=0.0, encode_status=EncodeStatus.ENCODING)
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    save_ret = atomic_result(lambda: save_audio_data(replace(update_data, category=category_data), save_product))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if thumbnail is not None:
        delete_thumbnails([obj.thumbnail], public_storage())

    if audio is not None:
        delete_stored_files([obj.audio], public_storage())
        start_encoder()

    if obj.hires is not None and hires_data is not None and hires_data.file != obj.hires.file:
        delete_stored_files([obj.hires.file], private_storage())

    if not obj.is_published and input.is_published and obj.encode_status == EncodeStatus.DONE:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.AUDIO, obj.id, NotificationObjectType.AUDIO)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.AUDIO.value, object_id=obj.id)

    return Result.ok(None)


@Result.shield_exception()
def delete_audios(user_id: int, ulids: list[str]) -> Result[None, InputError]:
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

    objs_ret = repo.bulk_get(delete_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    delete_ret = atomic_result(lambda: delete_audio_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    delete_thumbnails([obj.thumbnail for obj in objs], public_storage())
    delete_stored_files([obj.audio for obj in objs], public_storage())
    delete_stored_files([obj.hires.file for obj in objs if obj.hires is not None], private_storage())

    return Result.ok(None)

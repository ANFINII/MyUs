from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import validate_published_at, update_published_at
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, NotFoundError, Result, WriteError, InputError, ValidationError
from myus.utils.enum.media import CommentType, MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import PriceType, ProductItemType, ProductType, ProductStatus, SaleStatus
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.file import create_comic_page_url, comic_storage, delete_stored_files, public_storage
from myus.utils.functions.map import comment_type_no_map
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_comic_data, save_comic_data, delete_comic_data
from .dto import ComicCreateDTO, ComicDetailDTO, ComicUpdateDTO
from ...collection.series.convert import get_media_series_data
from ...common import media_sort_type, get_media_user_data
from ...dto import MediaCreateDTO
from ...interaction.comment.convert import get_comments_data
from ....like.convert import is_media_liked_data
from ...metadata.category.convert import get_category_data
from ....channel.core import get_channel_data
from ....notification.convert import create_notification_data, create_publish_notification_data
from ....payment.membership.convert import get_channel_member_data, check_limited_data
from ....payment.seller.convert import get_seller_currency_data
from ....product.convert import get_product_data, get_purchase_ids_data, get_product_purchase_ids_data


@Result.shield_exception()
def create_comic(user_id: int, input: ComicCreateDTO, thumbnail: UploadedFile, pages: list[UploadedFile]) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(thumbnail, ImageUpload.COMIC), *[(p, ImageUpload.COMIC_PAGE) for p in pages]])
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
    if input.price > 0:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        price = PriceData(id=0, ulid="", type=PriceType.ONE_TIME, interval=None, currency=currency, amount=input.price, created_at=datetime.min, externals=[])

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = ComicData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        thumbnail=save_upload(thumbnail, ImageUpload.COMIC, channel.ulid),
        free_pages=input.free_pages,
        view_count=0,
        like_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        pages=[save_upload(p, ImageUpload.COMIC_PAGE, channel.ulid) for p in pages],
        channel=channel,
        category=category_data,
        hashtags=[],
    )

    repo = injector.get(ComicInterface)
    create_ret = atomic_result(lambda: create_comic_data(new_data, price))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.COMIC, obj.id, NotificationObjectType.COMIC)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.COMIC.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def get_comics(id: int = 0, owner_id: int = 0, channel_id: int = 0, user_id: int | None = None, media_ids: list[int] | None = None, search: str = "", sort: MediaSort = MediaSort.RECOMMEND, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ComicData], int], FatalError]:
    repo = injector.get(ComicInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_trending=sort == MediaSort.TRENDING)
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

    data = [replace(o, thumbnail=create_url(o.thumbnail), pages=[]) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_comic_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[ComicDetailDTO, FindError]:
    repo = injector.get(ComicInterface)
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

    type_no = comment_type_no_map(CommentType.COMIC)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = is_media_liked_data(MediaType.COMIC, obj.id, user_id)
        if like_ret.is_err:
            return Result.err(like_ret.err_value)

        is_like = like_ret.ok_value

    member_ret = get_channel_member_data(obj.channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    is_member = member_ret.ok_value
    media_user_ret = get_media_user_data(is_like, is_member, obj.channel.id, user_id)
    if media_user_ret.is_err:
        return Result.err(media_user_ret.err_value)

    media_user = media_user_ret.ok_value
    is_shown = not obj.is_limited or is_member
    series_ret = get_media_series_data(MediaType.COMIC, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.COMIC, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    is_purchased = False
    if user_id is not None and product is not None and not is_owner:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    pages = obj.pages if product is None or is_owner or is_purchased else obj.pages[:obj.free_pages]
    data =ComicDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=create_url(obj.thumbnail),
        page_count=len(obj.pages),
        pages=[create_comic_page_url(p) for p in pages] if is_shown else [],
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        comments=comments,
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_comics_me(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ComicData], int], FatalError]:
    repo = injector.get(ComicInterface)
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

    data = [replace(o, thumbnail=create_url(o.thumbnail), pages=[]) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_comic_me(user_id: int, ulid: str) -> Result[tuple[ComicData, ProductData | None], FindError]:
    repo = injector.get(ComicInterface)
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
    product_ret = get_product_data(ProductType.COMIC, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    data = replace(obj, thumbnail=create_url(obj.thumbnail))
    return Result.ok((data, product))


@Result.shield_exception()
def update_comic(user_id: int, ulid: str, input: ComicUpdateDTO, thumbnail: UploadedFile | None, new_pages: list[UploadedFile]) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(thumbnail, ImageUpload.COMIC), *[(p, ImageUpload.COMIC_PAGE) for p in new_pages]])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(ComicInterface)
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

    published_at_ret = update_published_at(obj.published_at, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    published_at = published_at_ret.ok_value

    current_paths = set(obj.pages)
    kept_paths = [path for path in input.pages if path != ""]
    is_kept_valid = len(set(kept_paths)) == len(kept_paths) and all(path in current_paths for path in kept_paths)
    if not is_kept_valid or len(input.pages) - len(kept_paths) != len(new_pages):
        log.warning("pages mismatch", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.saveFailed"))

    product_ret = get_product_data(ProductType.COMIC, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_sale = input.sale_status != SaleStatus.FREE
    status = ProductStatus.STOPPED if input.sale_status == SaleStatus.STOPPED else ProductStatus.ON_SALE
    if not is_sale and product is not None:
        purchase_ids_ret = get_purchase_ids_data([product.id])
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        if len(purchase_ids) > 0:
            log.warning("purchased", ulid=ulid, user_id=user_id)
            return Result.err(ValidationError("error.saleStopPurchased"))

    save_product = replace(product, status=status) if is_sale and product is not None else None
    is_price_changed = product is None or input.price != product.price.amount
    if is_sale and is_price_changed:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        save_product = ProductData(
            id=product.id if product is not None else 0,
            ulid=product.ulid if product is not None else "",
            owner_id=user_id,
            type=ProductType.COMIC,
            name="",
            description="",
            status=status,
            items=[ProductItemData(object_type=ProductItemType.COMIC, object_id=obj.id)],
            price=PriceData(id=0, ulid="", type=PriceType.ONE_TIME, interval=None, currency=currency, amount=input.price, created_at=datetime.min, externals=[]),
            past_prices=[],
        )

    new_paths = [save_upload(p, ImageUpload.COMIC_PAGE, obj.channel.ulid) for p in new_pages]
    page_paths: list[str] = []
    for path in input.pages:
        page_paths.append(path if path != "" else new_paths.pop(0))

    update_data = replace(obj, title=input.title, content=input.content, pages=page_paths, free_pages=input.free_pages, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if thumbnail is not None:
        update_data = replace(update_data, thumbnail=save_upload(thumbnail, ImageUpload.COMIC, obj.channel.ulid))

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    save_ret = atomic_result(lambda: save_comic_data(replace(update_data, category=category_data), save_product))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if thumbnail is not None:
        delete_stored_files([obj.thumbnail], public_storage())

    if not obj.is_published and input.is_published:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.COMIC, obj.id, NotificationObjectType.COMIC)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.COMIC.value, object_id=obj.id)

    return Result.ok(None)


@Result.shield_exception()
def delete_comics(user_id: int, ulids: list[str]) -> Result[None, InputError]:
    repo = injector.get(ComicInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption(limit=len(ulids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    delete_ids = ids_ret.ok_value
    if len(delete_ids) != len(set(ulids)):
        log.warning("not found or owner mismatch", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    purchase_ids_ret = get_product_purchase_ids_data(ProductType.COMIC, delete_ids)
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
    delete_ret = atomic_result(lambda: delete_comic_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    delete_stored_files([obj.thumbnail for obj in objs], public_storage())
    delete_stored_files([page for obj in objs for page in obj.pages], comic_storage())

    return Result.ok(None)

from dataclasses import replace
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import update_published_at
from myus.domain.payment.data import Money
from myus.domain.payment.product.data import ProductData
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, InputError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import save_comic_data, delete_comic_data
from ...media.main.comic.dto import ComicUpdateDTO
from ...media.metadata.category.convert import get_category_data
from ...notification.convert import create_publish_notification_data
from ...payment.product.convert import get_product_data, get_product_purchase_ids_data, get_purchase_ids_data
from ...payment.seller.convert import get_seller_currency_data


@Result.shield_exception()
def get_manage_comics(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ComicData], int], FatalError]:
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

    data = [replace(o, image=create_url(o.image), pages=[]) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_manage_comic(user_id: int, ulid: str) -> Result[tuple[ComicData, ProductData | None], FindError]:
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
    data = replace(obj, image=create_url(obj.image))
    return Result.ok((data, product))


@Result.shield_exception()
def update_manage_comic(user_id: int, ulid: str, input: ComicUpdateDTO, image: UploadedFile | None, new_pages: list[UploadedFile]) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(image, ImageUpload.COMIC), *[(p, ImageUpload.COMIC_PAGE) for p in new_pages]])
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
    if input.price == 0 and product is not None:
        purchase_ids_ret = get_purchase_ids_data([product.id])
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        if len(purchase_ids) > 0:
            log.warning("purchased", ulid=ulid, user_id=user_id)
            return Result.err(ValidationError("error.saleStopPurchased"))

    save_product = product if input.price > 0 else None
    is_price_changed = product is None or input.price != product.price.amount
    if input.price > 0 and is_price_changed:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        save_product = ProductData(
            id=product.id if product is not None else 0,
            ulid=product.ulid if product is not None else "",
            seller_id=user_id,
            type=ProductType.COMIC,
            object_id=obj.id,
            price=Money(amount=input.price, currency=currency),
        )

    new_paths = [save_upload(p, ImageUpload.COMIC_PAGE, obj.channel.ulid) for p in new_pages]
    page_paths: list[str] = []
    for path in input.pages:
        page_paths.append(path if path != "" else new_paths.pop(0))

    update_data = replace(obj, title=input.title, content=input.content, pages=page_paths, free_pages=input.free_pages, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if image is not None:
        update_data = replace(update_data, image=save_upload(image, ImageUpload.COMIC, obj.channel.ulid))

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    save_ret = atomic_result(lambda: save_comic_data(replace(update_data, category=category_data), save_product))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if not obj.is_published and input.is_published:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.COMIC, obj.id, NotificationObjectType.COMIC)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_comic(user_id: int, ulids: list[str]) -> Result[None, InputError]:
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

    delete_ret = atomic_result(lambda: delete_comic_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

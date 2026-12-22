from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import validate_published_at, update_published_at
from myus.domain.message.interface import FilterOption as MessageFilterOption, MessageInterface, PageOption as MessagePageOption, SortOption as MessageSortOption
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.domain.product.validation import standard_price_max
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidationError, WriteError, InputError
from myus.utils.enum.media import MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import PriceType, ProductItemType, ProductType, ProductStatus, SaleStatus
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.file import delete_stored_files, public_storage
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_chat_data, save_chat_data, delete_chat_data
from .dto import ChatCreateDTO, ChatDetailDTO, ChatUpdateDTO
from ...collection.series.convert import get_media_series_data
from ...common import media_sort_type, get_media_user_data
from ...dto import MediaCreateDTO
from ...interaction.message.convert import get_messages_data
from ...metadata.category.convert import get_category_data
from ....channel.core import get_channel_data
from ....like.convert import is_media_liked_data
from ....notification.convert import create_notification_data, create_publish_notification_data
from ....payment.membership.convert import get_channel_member_data, check_limited_data, get_chat_joinable_data
from ....payment.seller.convert import get_seller_currency_data
from ....payment.subscription.convert import get_high_price_data
from ....product.convert import get_active_purchase_data, get_product_data, get_product_purchase_ids_data, get_purchase_ids_data


@Result.shield_exception()
def create_chat(user_id: int, input: ChatCreateDTO, thumbnail: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(thumbnail, ImageUpload.CHAT)])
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

    if input.ends_on is not None and timezone.localdate(input.published_at) > input.ends_on:
        return Result.err(ValidationError("error.publishedAtAfterPeriod"))

    is_sale = input.price > 0
    if is_sale and input.ends_on is not None and input.sale_ends_on is None:
        return Result.err(ValidationError("error.salePeriodRequired"))

    price: PriceData | None = None
    if is_sale:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        if input.price > standard_price_max(ProductType.CHAT):
            high_price_ret = get_high_price_data(user_id)
            if high_price_ret.is_err:
                return Result.err(high_price_ret.err_value)

            is_high_price = high_price_ret.ok_value
            if not is_high_price:
                log.info("plan required", user_id=user_id, price=input.price)
                return Result.err(ForbiddenError("error.highPricePlanRequired"))

        price = PriceData(id=0, ulid="", type=PriceType.ONE_TIME, interval=None, currency=currency, amount=input.price, created_at=datetime.min, externals=[])

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = ChatData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        thumbnail=save_upload(thumbnail, ImageUpload.CHAT, channel.ulid),
        ends_on=input.ends_on,
        sale_ends_on=input.sale_ends_on if is_sale else None,
        view_count=0,
        like_count=0,
        thread_count=0,
        joined_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category_data,
        hashtags=[],
    )

    repo = injector.get(ChatInterface)
    create_ret = atomic_result(lambda: create_chat_data(new_data, price))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.CHAT, obj.id, NotificationObjectType.CHAT)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.CHAT.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def get_chats(id: int = 0, owner_id: int = 0, channel_id: int = 0, user_id: int | None = None, media_ids: list[int] | None = None, search: str = "", sort: MediaSort = MediaSort.RECOMMEND, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ChatData], int], FatalError]:
    repo = injector.get(ChatInterface)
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
    data = [replace(o, thumbnail=create_url(o.thumbnail)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_chat_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[ChatDetailDTO, FindError]:
    repo = injector.get(ChatInterface)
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
    product_ret = get_product_data(ProductType.CHAT, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    purchase = None
    if user_id is not None and product is not None and not is_owner:
        purchase_ret = get_active_purchase_data(product.id, user_id)
        if purchase_ret.is_err:
            return Result.err(purchase_ret.err_value)

        purchase = purchase_ret.ok_value

    is_purchased = purchase is not None

    is_like = False
    if user_id is not None:
        like_ret = is_media_liked_data(MediaType.CHAT, obj.id, user_id)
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
    messages = []
    if is_shown and (product is None or is_owner or is_purchased):
        messages_ret = get_messages_data(obj.id, user_id)
        if messages_ret.is_err:
            return Result.err(messages_ret.err_value)

        messages = messages_ret.ok_value

    series_ret = get_media_series_data(MediaType.CHAT, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    data =ChatDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=create_url(obj.thumbnail),
        thread_count=obj.thread_count,
        joined_count=obj.joined_count,
        ends_on=obj.ends_on,
        sale_ends_on=obj.sale_ends_on,
        expires_at=purchase.expires_at if purchase is not None else None,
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
        messages=messages,
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def is_joinable_chat(user_id: int | None, ulid: str) -> Result[bool, FatalError]:
    repo = injector.get(ChatInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(False)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    joinable_ret = get_chat_joinable_data(objs[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    return Result.ok(is_joinable)


@Result.shield_exception()
def get_chats_me(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ChatData], int], FatalError]:
    repo = injector.get(ChatInterface)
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
    data = [replace(o, thumbnail=create_url(o.thumbnail)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_chat_me(user_id: int, ulid: str) -> Result[tuple[ChatData, ProductData | None], FindError]:
    repo = injector.get(ChatInterface)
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
    product_ret = get_product_data(ProductType.CHAT, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    return Result.ok((replace(obj, thumbnail=create_url(obj.thumbnail)), product))


@Result.shield_exception()
def update_chat(user_id: int, ulid: str, input: ChatUpdateDTO, thumbnail: UploadedFile | None = None) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(thumbnail, ImageUpload.CHAT)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(ChatInterface)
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

    if input.ends_on is not None and timezone.localdate(published_at) > input.ends_on:
        return Result.err(ValidationError("error.publishedAtAfterPeriod"))

    product_ret = get_product_data(ProductType.CHAT, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_sale = input.sale_status != SaleStatus.FREE
    status = ProductStatus.STOPPED if input.sale_status == SaleStatus.STOPPED else ProductStatus.ON_SALE
    purchase_ids: list[int] = []
    if product is not None:
        purchase_ids_ret = get_purchase_ids_data([product.id])
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value

    if not is_sale and len(purchase_ids) > 0:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.saleStopPurchased"))

    sale_ends_on = input.sale_ends_on if is_sale else None
    if is_sale and input.ends_on is not None and sale_ends_on is None:
        return Result.err(ValidationError("error.salePeriodRequired"))

    is_sale_period_shortened = sale_ends_on is not None and (obj.sale_ends_on is None or sale_ends_on < obj.sale_ends_on)
    if len(purchase_ids) > 0 and is_sale_period_shortened:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.salePeriodShortened"))

    is_period_extended = obj.ends_on is not None and input.ends_on is not None and input.ends_on > obj.ends_on
    if len(purchase_ids) > 0 and input.ends_on != obj.ends_on and not is_period_extended:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.periodShortened"))

    save_product = replace(product, status=status) if is_sale and product is not None else None
    is_price_changed = product is None or input.price != product.price.amount
    if is_sale and is_price_changed:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        if input.price > standard_price_max(ProductType.CHAT):
            high_price_ret = get_high_price_data(user_id)
            if high_price_ret.is_err:
                return Result.err(high_price_ret.err_value)

            is_high_price = high_price_ret.ok_value
            if not is_high_price:
                log.info("plan required", user_id=user_id, price=input.price)
                return Result.err(ForbiddenError("error.highPricePlanRequired"))

        save_product = ProductData(
            id=product.id if product is not None else 0,
            ulid=product.ulid if product is not None else "",
            owner_id=user_id,
            type=ProductType.CHAT,
            name="",
            description="",
            status=status,
            items=[ProductItemData(object_type=ProductItemType.CHAT, object_id=obj.id)],
            price=PriceData(id=0, ulid="", type=PriceType.ONE_TIME, interval=None, currency=currency, amount=input.price, created_at=datetime.min, externals=[]),
            past_prices=[],
        )

    update_data = replace(obj, title=input.title, content=input.content, ends_on=input.ends_on, sale_ends_on=sale_ends_on, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if thumbnail is not None:
        update_data = replace(update_data, thumbnail=save_upload(thumbnail, ImageUpload.CHAT, obj.channel.ulid))

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    extend_period = obj.ends_on if len(purchase_ids) > 0 and is_period_extended else None
    save_ret = atomic_result(lambda: save_chat_data(replace(update_data, category=category_data), save_product, extend_period))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if thumbnail is not None:
        delete_stored_files([obj.thumbnail], public_storage())

    extended_user_ids = save_ret.ok_value
    for extended_user_id in extended_user_ids:
        extend_notification_ret = create_notification_data(user_id, extended_user_id, NotificationTypeNo.EXTEND, obj.id, NotificationObjectType.CHAT)
        if extend_notification_ret.is_err:
            log.error("create failed", error=extend_notification_ret.err_value.message, object_type=NotificationObjectType.CHAT.value, object_id=obj.id)

    if not obj.is_published and input.is_published:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.CHAT, obj.id, NotificationObjectType.CHAT)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.CHAT.value, object_id=obj.id)

    return Result.ok(None)


@Result.shield_exception()
def delete_chats(user_id: int, ulids: list[str]) -> Result[None, InputError]:
    repo = injector.get(ChatInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption(limit=len(ulids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    delete_ids = ids_ret.ok_value
    if len(delete_ids) != len(set(ulids)):
        log.warning("not found or owner mismatch", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    purchase_ids_ret = get_product_purchase_ids_data(ProductType.CHAT, delete_ids)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) > 0:
        log.warning("purchased", ulids=ulids, user_id=user_id)
        return Result.err(ValidationError("error.deletePurchased"))

    message_repo = injector.get(MessageInterface)
    reply_ids_ret = message_repo.get_ids(MessageFilterOption(chat_ids=delete_ids, is_parent=False), MessageSortOption(), MessagePageOption())
    if reply_ids_ret.is_err:
        return Result.err(reply_ids_ret.err_value)

    reply_ids = reply_ids_ret.ok_value
    objs_ret = repo.bulk_get(delete_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    delete_ret = atomic_result(lambda: delete_chat_data(delete_ids, reply_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    delete_stored_files([obj.thumbnail for obj in objs], public_storage())

    return Result.ok(None)

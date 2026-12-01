from dataclasses import replace
from django.utils import timezone
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import update_published_at
from myus.domain.message.interface import FilterOption as MessageFilterOption, MessageInterface, PageOption as MessagePageOption, SortOption as MessageSortOption
from myus.domain.payment.data import Money
from myus.domain.payment.product.data import ProductData
from myus.domain.payment.product.validation import standard_price_max
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, InputError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType
from myus.utils.functions.transaction import atomic_result
from .convert import save_chat_data, delete_chat_data
from ...media.main.chat.dto import ChatUpdateDTO
from ...media.metadata.category.convert import get_category_data
from ...notification.convert import create_notification_data, create_publish_notification_data
from ...payment.product.convert import get_product_data, get_product_purchase_ids_data, get_purchase_ids_data
from ...payment.seller.convert import get_seller_currency_data
from ...payment.subscription.convert import get_high_price_data


@Result.shield_exception()
def get_manage_chats(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ChatData], int], FatalError]:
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
    return Result.ok((objs, total))


@Result.shield_exception()
def get_manage_chat(user_id: int, ulid: str) -> Result[tuple[ChatData, ProductData | None], FindError]:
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
    return Result.ok((obj, product))


@Result.shield_exception()
def update_manage_chat(user_id: int, ulid: str, input: ChatUpdateDTO) -> Result[None, WriteError]:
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
    purchase_ids: list[int] = []
    if product is not None:
        purchase_ids_ret = get_purchase_ids_data([product.id])
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value

    if input.price == 0 and len(purchase_ids) > 0:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.saleStopPurchased"))

    sale_ends_on = input.sale_ends_on if input.price > 0 else None
    if input.price > 0 and input.ends_on is not None and sale_ends_on is None:
        return Result.err(ValidationError("error.salePeriodRequired"))

    is_sale_period_shortened = sale_ends_on is not None and (obj.sale_ends_on is None or sale_ends_on < obj.sale_ends_on)
    if len(purchase_ids) > 0 and is_sale_period_shortened:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.salePeriodShortened"))

    is_period_extended = obj.ends_on is not None and input.ends_on is not None and input.ends_on > obj.ends_on
    if len(purchase_ids) > 0 and input.ends_on != obj.ends_on and not is_period_extended:
        log.warning("purchased", ulid=ulid, user_id=user_id)
        return Result.err(ValidationError("error.periodShortened"))

    save_product = product if input.price > 0 else None
    is_price_changed = product is None or input.price != product.price.amount
    if input.price > 0 and is_price_changed:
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
            seller_id=user_id,
            type=ProductType.CHAT,
            object_id=obj.id,
            price=Money(amount=input.price, currency=currency),
        )

    update_data = replace(obj, title=input.title, content=input.content, ends_on=input.ends_on, sale_ends_on=sale_ends_on, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    extend_period = obj.ends_on if len(purchase_ids) > 0 and is_period_extended else None
    save_ret = atomic_result(lambda: save_chat_data(replace(update_data, category=category_data), save_product, extend_period))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    extended_user_ids = save_ret.ok_value
    for extended_user_id in extended_user_ids:
        extend_notification_ret = create_notification_data(user_id, extended_user_id, NotificationTypeNo.EXTEND, obj.id, NotificationObjectType.CHAT)
        if extend_notification_ret.is_err:
            return Result.err(extend_notification_ret.err_value)

    if not obj.is_published and input.is_published:
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.CHAT, obj.id, NotificationObjectType.CHAT)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_chat(user_id: int, ulids: list[str]) -> Result[None, InputError]:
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
    delete_ret = atomic_result(lambda: delete_chat_data(delete_ids, reply_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)

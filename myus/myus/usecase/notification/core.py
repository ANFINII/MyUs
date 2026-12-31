from datetime import datetime, timedelta, timezone
from myus.domain.notification.data import NotificationContentData
from myus.domain.notification.interface import FilterOption, NotificationInterface, PageOption, SortOption
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, PurchaseInterface, SortOption as PurchaseSortOption
from myus.domain.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType
from .convert import create_notification_data, get_notification_data, get_notification_user_map_data, get_user_enabled_types_data, CHAT_EXPIRE_NOTICE_DAYS
from .dto import NotificationItemDTO, NotificationDTO
from ..media.main.chat.core import is_joinable_chat
from ..media.metadata.relation.convert import get_parent_titles_data


@Result.shield_exception()
def get_notification(user_id: int) -> Result[NotificationDTO, FatalError]:
    enabled_types_ret = get_user_enabled_types_data(user_id)
    if enabled_types_ret.is_err:
        return Result.err(enabled_types_ret.err_value)

    enabled_types = enabled_types_ret.ok_value
    if len(enabled_types) == 0:
        return Result.ok(NotificationDTO(count=0, items=[]))

    repo = injector.get(NotificationInterface)
    objs_ret = get_notification_data(user_id, enabled_types)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(NotificationDTO(count=0, items=[]))

    confirmed_ids_ret = repo.get_ids(FilterOption(ids=[o.id for o in objs], confirmed_user_id=user_id), SortOption(), PageOption())
    if confirmed_ids_ret.is_err:
        return Result.err(confirmed_ids_ret.err_value)

    confirmed_notification_ids = confirmed_ids_ret.ok_value
    confirmed_ids = set(confirmed_notification_ids)

    user_ids = list({n.sender_id for n in objs} | {n.receiver_id for n in objs if n.receiver_id != 0})
    user_map_ret = get_notification_user_map_data(user_ids)
    if user_map_ret.is_err:
        return Result.err(user_map_ret.err_value)

    user_map = user_map_ret.ok_value

    parent_titles: dict[int, str] = {}
    for media_type in MediaType:
        relations = [o for o in objs if o.type_no == NotificationTypeNo.RELATION and o.object_type == media_type.value]
        if len(relations) == 0:
            continue

        titles_ret = get_parent_titles_data(user_id, media_type, [o.object_id for o in relations])
        if titles_ret.is_err:
            return Result.err(titles_ret.err_value)

        titles = titles_ret.ok_value
        parent_titles.update({o.id: titles[o.object_id] for o in relations if o.object_id in titles})

    joinable_map: dict[str, bool] = {}
    for chat_ulid in {o.content.media_ulid for o in objs if o.object_type == NotificationObjectType.MESSAGE and o.content is not None}:
        joinable_ret = is_joinable_chat(user_id, chat_ulid)
        if joinable_ret.is_err:
            return Result.err(joinable_ret.err_value)

        joinable_map[chat_ulid] = joinable_ret.ok_value

    items: list[NotificationItemDTO] = []
    for o in objs:
        sender = user_map.get(o.sender_id)
        if sender is None or o.content is None:
            continue

        if o.type_no == NotificationTypeNo.RELATION and o.id not in parent_titles:
            continue

        if o.object_type == NotificationObjectType.MESSAGE and not joinable_map[o.content.media_ulid]:
            continue

        item = NotificationItemDTO(
            ulid=o.ulid,
            object_type=o.object_type,
            type_no=o.type_no,
            type_name=o.type_name,
            is_confirmed=o.id in confirmed_ids,
            sender=sender,
            content_object=NotificationContentData(
                id=o.object_id,
                ulid=o.content.ulid,
                media_type=o.content.media_type,
                media_ulid=o.content.media_ulid,
                thread_ulid=o.content.thread_ulid,
                title=parent_titles.get(o.id, o.content.title),
                child_title=o.content.title if o.id in parent_titles else "",
                text=o.content.text,
                view_count=o.content.view_count,
                price=o.content.price,
            ),
            receiver=user_map.get(o.receiver_id),
        )
        items.append(item)

    return Result.ok(NotificationDTO(count=len([item for item in items if not item.is_confirmed]), items=items))


@Result.shield_exception()
def notification_delete(user_id: int, ulid: str) -> Result[None, FatalError]:
    repo = injector.get(NotificationInterface)
    ret = repo.delete_by_user(ulid, user_id)
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def notification_confirm(user_id: int, ulid: str) -> Result[None, FatalError]:
    repo = injector.get(NotificationInterface)
    ret = repo.confirm(ulid, user_id)
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def notify_chat_expiring() -> Result[int, FatalError]:
    repo = injector.get(NotificationInterface)
    purchase_repo = injector.get(PurchaseInterface)
    product_repo = injector.get(ProductInterface)
    now = datetime.now(timezone.utc)
    notice_at = now + timedelta(days=CHAT_EXPIRE_NOTICE_DAYS)
    purchase_ids_ret = purchase_repo.get_ids(PurchaseFilterOption(active_at=now, expires_before=notice_at), PurchaseSortOption(), PurchasePageOption())
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) == 0:
        return Result.ok(0)

    purchases_ret = purchase_repo.bulk_get(purchase_ids)
    if purchases_ret.is_err:
        return Result.err(purchases_ret.err_value)

    purchases = purchases_ret.ok_value
    products_ret = product_repo.bulk_get(list({p.product_id for p in purchases}))
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    product_map = {p.id: p for p in products if p.type == ProductType.CHAT}
    notified_count = 0
    for purchase in purchases:
        product = product_map.get(purchase.product_id)
        if product is None:
            continue

        later_ids_ret = purchase_repo.get_ids(PurchaseFilterOption(user_id=purchase.user_id, product_ids=[product.id], active_at=notice_at), PurchaseSortOption(), PurchasePageOption(limit=1))
        if later_ids_ret.is_err:
            return Result.err(later_ids_ret.err_value)

        later_ids = later_ids_ret.ok_value
        if len(later_ids) > 0:
            continue

        notified_filter = FilterOption(type_no=NotificationTypeNo.EXPIRE, object_type=NotificationObjectType.CHAT, object_ids=[product.items[0].object_id], receiver_id=purchase.user_id, created_after=now - timedelta(days=CHAT_EXPIRE_NOTICE_DAYS))
        notified_ids_ret = repo.get_ids(notified_filter, SortOption(), PageOption(limit=1))
        if notified_ids_ret.is_err:
            return Result.err(notified_ids_ret.err_value)

        notified_ids = notified_ids_ret.ok_value
        if len(notified_ids) > 0:
            continue

        obj_ret = create_notification_data(product.owner_id, purchase.user_id, NotificationTypeNo.EXPIRE, product.items[0].object_id, NotificationObjectType.CHAT)
        if obj_ret.is_err:
            return Result.err(obj_ret.err_value)

        notified_count += 1

    return Result.ok(notified_count)

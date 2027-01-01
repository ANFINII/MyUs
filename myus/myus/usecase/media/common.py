from dataclasses import replace
from datetime import datetime
from typing import assert_never
from django.utils import timezone
from myus.domain.channel.data import ChannelData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.common import FilterOption as MediaFilterOption, SortOption as MediaSortOption, SortType
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.media.video.interface import VideoInterface
from myus.domain.product.data import PriceData, ProductData, ProductItemData
from myus.domain.product.validation import standard_price_max
from myus.domain.subscribe.interface import FilterOption, PageOption, SortOption, SubscribeInterface
from myus.domain.analytics.data import AnalyticsData
from myus.domain.view_log.data import ViewLogData
from myus.domain.view_log.interface import ViewLogInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, ForbiddenError, Result
from myus.utils.enum.access_log import AccessType
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsSource
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaColumn, MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import PriceType, ProductStatus, ProductType
from myus.utils.functions.map import media_period_from, product_item_type
from .dto import MediaFilterDTO
from .metadata.category.convert import get_category_data
from ..access_log.convert import save_access_data
from ..analytics.convert import save_analytics_daily_data
from ..like.convert import is_media_liked_data
from ..notification.convert import create_notification_data, delete_notification_data
from ..payment.membership.convert import get_channel_member_data
from ..payment.seller.convert import get_seller_currency_data
from ..payment.subscription.convert import get_plan_data
from ..user.dto import MediaUserDTO


type MediaInterfaceType = VideoInterface | AudioInterface | BlogInterface | ComicInterface | PictureInterface | ChatInterface
VIEWS_THRESHOLDS = (10000, 100000, 1000000, 10000000, 100000000, 1000000000)


def get_media_repository(media_type: MediaType) -> MediaInterfaceType:
    match media_type:
        case MediaType.VIDEO:
            return injector.get(VideoInterface)
        case MediaType.AUDIO:
            return injector.get(AudioInterface)
        case MediaType.BLOG:
            return injector.get(BlogInterface)
        case MediaType.COMIC:
            return injector.get(ComicInterface)
        case MediaType.PICTURE:
            return injector.get(PictureInterface)
        case MediaType.CHAT:
            return injector.get(ChatInterface)
        case _:
            assert_never(media_type)


def media_filter_option(filter: MediaFilterOption, input: MediaFilterDTO | None) -> MediaFilterOption:
    if input is None:
        return filter
    published_from = media_period_from(input.period) if input.period is not None else None
    return replace(filter, is_paid=input.is_paid, is_limited=input.is_limited, category_ulid=input.category_ulid, subscriber_id=input.subscriber_id, published_from=published_from)


def media_sort_type(sort: MediaSort) -> SortType:
    match sort:
        case MediaSort.LATEST:
            return SortType.CREATED_AT
        case MediaSort.RECOMMEND | MediaSort.TRENDING:
            return SortType.SCORE
        case _:
            assert_never(sort)


def media_sort_option(column: MediaColumn | None, is_asc: bool) -> MediaSortOption:
    if column is None:
        return MediaSortOption()
    return MediaSortOption(is_asc=is_asc, sort_type=SortType[column.name])


@Result.shield_exception()
def get_media_user_data(media_type: MediaType, media_id: int, channel: ChannelData, user_id: int | None) -> Result[MediaUserDTO, FatalError]:
    is_like = False
    if user_id is not None:
        like_ret = is_media_liked_data(media_type, media_id, user_id)
        if like_ret.is_err:
            return Result.err(like_ret.err_value)

        is_like = like_ret.ok_value

    member_ret = get_channel_member_data(channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    is_member = member_ret.ok_value
    subscribe_repo = injector.get(SubscribeInterface)
    subscribe = None
    if user_id is not None:
        ids_ret = subscribe_repo.get_ids(FilterOption(user_id=user_id, channel_id=channel.id), SortOption(), PageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        subscribes_ret = subscribe_repo.bulk_get(ids)
        if subscribes_ret.is_err:
            return Result.err(subscribes_ret.err_value)

        subscribes = subscribes_ret.ok_value
        subscribe = subscribes[0] if len(subscribes) > 0 else None

    data = MediaUserDTO(
        is_like=is_like,
        is_subscribe=subscribe.is_active if subscribe else False,
        is_member=is_member,
    )

    return Result.ok(data)


@Result.shield_exception()
def save_view_log_data(media_type: MediaType, category_ulid: str, region: Region | None) -> Result[None, FatalError]:
    category_id = 0
    if category_ulid != "":
        category_ret = get_category_data(category_ulid)
        if category_ret.is_err:
            return Result.err(category_ret.err_value)

        category = category_ret.ok_value
        category_id = category.id

    repo = injector.get(ViewLogInterface)
    save_ret = repo.bulk_save([ViewLogData(id=0, category_id=category_id, media_type=media_type, region=region, created_at=timezone.now())])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_view_count_data(media_type: MediaType, media_id: int, view_count: int, analytics: AnalyticsData, ip_address: str, category_ulid: str, region: Region | None, source: AnalyticsSource) -> Result[int, FatalError]:
    repo = get_media_repository(media_type)
    access_ret = save_access_data(ip_address, AccessType(media_type.value), media_id)
    if access_ret.is_err:
        return Result.err(access_ret.err_value)

    is_accessed = access_ret.ok_value
    if not is_accessed:
        return Result.ok(view_count)

    view_count_ret = repo.save_view_count(media_id)
    if view_count_ret.is_err:
        return Result.err(view_count_ret.err_value)

    new_view_count = view_count_ret.ok_value
    view_ret = save_view_log_data(media_type, category_ulid, region)
    if view_ret.is_err:
        return Result.err(view_ret.err_value)

    count_ret = save_analytics_daily_data(analytics, AnalyticsMetric.VIEW, source)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    hour_ret = save_analytics_daily_data(analytics, AnalyticsMetric.VIEW_HOUR, position=timezone.localtime().hour)
    if hour_ret.is_err:
        return Result.err(hour_ret.err_value)

    if new_view_count in VIEWS_THRESHOLDS:
        notification_ret = create_views_notification_data(analytics.owner_id, NotificationObjectType(media_type.value), media_id)
        if notification_ret.is_err:
            return Result.err(notification_ret.err_value)

    return Result.ok(new_view_count)


@Result.shield_exception()
def create_views_notification_data(owner_id: int, object_type: NotificationObjectType, object_id: int) -> Result[None, FatalError]:
    delete_ret = delete_notification_data(object_type, [object_id], NotificationTypeNo.VIEWS, owner_id)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    create_ret = create_notification_data(owner_id, owner_id, NotificationTypeNo.VIEWS, object_id, object_type)
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def check_high_price_data(user_id: int, product_type: ProductType, price: int) -> Result[None, AccessError]:
    if price <= standard_price_max(product_type):
        return Result.ok(None)

    plan_ret = get_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    if plan is None or not plan.is_high_price:
        log.info("plan required", user_id=user_id, price=price)
        return Result.err(ForbiddenError("error.highPricePlanRequired"))

    return Result.ok(None)


@Result.shield_exception()
def create_price_data(user_id: int, price: int) -> Result[PriceData, AccessError]:
    currency_ret = get_seller_currency_data(user_id)
    if currency_ret.is_err:
        return Result.err(currency_ret.err_value)

    currency = currency_ret.ok_value
    return Result.ok(PriceData(id=0, ulid="", type=PriceType.ONE_TIME, interval=None, currency=currency, amount=price, created_at=datetime.min, externals=[]))


def media_product_data(product: ProductData | None, owner_id: int, product_type: ProductType, object_id: int, status: ProductStatus, price: PriceData) -> ProductData:
    item_type = product_item_type(product_type)
    return ProductData(
        id=product.id if product is not None else 0,
        ulid=product.ulid if product is not None else "",
        owner_id=owner_id,
        type=product_type,
        name="",
        description="",
        status=status,
        items=[ProductItemData(object_type=item_type, object_id=object_id)] if item_type is not None else [],
        price=price,
        past_prices=[],
    )

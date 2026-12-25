from dataclasses import replace
from datetime import date, datetime, time, timedelta, timezone
from django.utils.timezone import localdate, make_aware
from myus.domain.advertise.log.data import AdvertiseLogData
from myus.domain.advertise.log.interface import FilterOption as LogFilterOption
from myus.domain.advertise.price import AD_SHARE_MIN, AD_SHARE_VIEW_DAYS, ad_share, ad_work_share
from myus.domain.advertise.share.data import AdvertiseShareData
from myus.domain.advertise.share.interface import AdvertiseShareInterface, FilterOption as ShareFilterOption, PageOption as SharePageOption, SortOption as ShareSortOption
from myus.domain.advertise.share_channel.data import AdvertiseShareChannelData
from myus.domain.advertise.share_channel.interface import AdvertiseShareChannelInterface, FilterOption as ShareChannelFilterOption, PageOption as ShareChannelPageOption, SortOption as ShareChannelSortOption
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface, FilterOption as DailyFilterOption
from myus.domain.analytics.interface import AnalyticsInterface
from myus.domain.channel.data import ChannelData
from myus.domain.channel.interface import ChannelInterface
from myus.domain.payment.event.data import AdSharePaidContentData, PaymentEventData
from myus.domain.payment.provider.data import TransferData, TransferFailedData, TransferSuccessData
from myus.domain.payment.provider.interface import PaymentInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidateError, ValidationError
from myus.utils.enum.advertise import AdLogType, AdShareStatus
from myus.utils.enum.analytics import AnalyticsMetric, AnalyticsObjectType
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType
from myus.utils.enum.payment import PaymentProvider, WebhookEventType
from myus.utils.functions.transaction import atomic_result
from .dto import AdShareWorkDTO
from ..event.convert import save_payment_event_data
from ..seller.convert import get_payment_seller_data
from ...advertise.convert import get_ad_logs_data
from ...analytics.common import get_analytics_media_map_data
from ...channel.core import get_user_channels
from ...user.core import get_user_data


def share_status(share_channel: AdvertiseShareChannelData | None) -> AdShareStatus:
    if share_channel is None:
        return AdShareStatus.DISABLED
    if share_channel.started_at is None:
        return AdShareStatus.STOPPED
    return AdShareStatus.ENABLED


def month_range(month: date) -> tuple[datetime, datetime]:
    start = month.replace(day=1)
    end = (start + timedelta(days=31)).replace(day=1)
    return make_aware(datetime.combine(start, time.min)), make_aware(datetime.combine(end, time.min))


@Result.shield_exception()
def get_channel_view_count_data(channel_id: int) -> Result[int, FatalError]:
    repo = injector.get(AnalyticsDailyInterface)
    today = localdate()
    filter = DailyFilterOption(
        channel_id=channel_id,
        object_types=[AnalyticsObjectType(t.value) for t in MediaType],
        metrics=[AnalyticsMetric.VIEW],
        counted_from=today - timedelta(days=AD_SHARE_VIEW_DAYS - 1),
        counted_to=today,
    )
    totals_ret = repo.sum_by_day(filter)
    if totals_ret.is_err:
        return Result.err(totals_ret.err_value)

    totals = totals_ret.ok_value
    return Result.ok(sum(t.count for t in totals))


@Result.shield_exception()
def get_share_channel_data(channel_id: int) -> Result[AdvertiseShareChannelData | None, FatalError]:
    repo = injector.get(AdvertiseShareChannelInterface)
    ids_ret = repo.get_ids(ShareChannelFilterOption(channel_ids=[channel_id]), ShareChannelSortOption(), ShareChannelPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def get_shares_data(filter: ShareFilterOption) -> Result[list[AdvertiseShareData], FatalError]:
    repo = injector.get(AdvertiseShareInterface)
    ids_ret = repo.get_ids(filter, ShareSortOption(), SharePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return repo.bulk_get(ids)


@Result.shield_exception()
def get_channel_amount_data(channel_id: int, start: datetime, end: datetime) -> Result[int, FatalError]:
    logs_ret = get_ad_logs_data(LogFilterOption(channel_id=channel_id, is_charged=True, created_from=start, created_to=end))
    if logs_ret.is_err:
        return Result.err(logs_ret.err_value)

    logs = logs_ret.ok_value
    return Result.ok(sum(o.amount for o in logs))


@Result.shield_exception()
def get_user_amount_data(channel_ids: list[int], started_at_map: dict[int, datetime], month: date) -> Result[int, FatalError]:
    start, end = month_range(month)
    total = 0
    for channel_id in channel_ids:
        amount_ret = get_channel_amount_data(channel_id, max(started_at_map[channel_id], start), end)
        if amount_ret.is_err:
            return Result.err(amount_ret.err_value)

        channel_amount = amount_ret.ok_value
        total += channel_amount

    return Result.ok(ad_share(total))


@Result.shield_exception()
def get_started_at_map_data(channel_ids: list[int]) -> Result[dict[int, datetime], FatalError]:
    if len(channel_ids) == 0:
        return Result.ok({})

    repo = injector.get(AdvertiseShareChannelInterface)
    ids_ret = repo.get_ids(ShareChannelFilterOption(channel_ids=channel_ids, is_started=True), ShareChannelSortOption(), ShareChannelPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    share_channels_ret = repo.bulk_get(ids)
    if share_channels_ret.is_err:
        return Result.err(share_channels_ret.err_value)

    share_channels = share_channels_ret.ok_value
    return Result.ok({c.channel_id: c.started_at for c in share_channels if c.started_at is not None})


@Result.shield_exception()
def get_estimated_shares_data(user_id: int, closed_months: list[str]) -> Result[list[AdvertiseShareData], FatalError]:
    channels_ret = get_user_channels(user_id)
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    started_at_map_ret = get_started_at_map_data([c.id for c in channels])
    if started_at_map_ret.is_err:
        return Result.err(started_at_map_ret.err_value)

    started_at_map = started_at_map_ret.ok_value
    if len(started_at_map) == 0:
        return Result.ok([])

    this_month = localdate().replace(day=1)
    last_month = (this_month - timedelta(days=1)).replace(day=1)
    objs: list[AdvertiseShareData] = []
    for month in [this_month, last_month]:
        month_text = f"{month:%Y-%m}"
        if month_text in closed_months:
            continue

        amount_ret = get_user_amount_data(list(started_at_map), started_at_map, month)
        if amount_ret.is_err:
            return Result.err(amount_ret.err_value)

        amount = amount_ret.ok_value
        if amount == 0 and month != this_month:
            continue

        objs.append(AdvertiseShareData(
            id=0,
            user_id=user_id,
            external_id="",
            month=month_text,
            amount=amount,
            transfer_amount=0,
            transferred_at=None,
        ))

    return Result.ok(objs)


@Result.shield_exception()
def get_share_works_data(user_id: int, month: date) -> Result[list[AdShareWorkDTO], FatalError]:
    channels_ret = get_user_channels(user_id)
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    started_at_map_ret = get_started_at_map_data([c.id for c in channels])
    if started_at_map_ret.is_err:
        return Result.err(started_at_map_ret.err_value)

    started_at_map = started_at_map_ret.ok_value
    start, end = month_range(month)
    logs: list[tuple[ChannelData, AdvertiseLogData]] = []
    for channel in [c for c in channels if c.id in started_at_map]:
        logs_ret = get_ad_logs_data(LogFilterOption(channel_id=channel.id, is_charged=True, created_from=max(started_at_map[channel.id], start), created_to=end))
        if logs_ret.is_err:
            return Result.err(logs_ret.err_value)

        channel_logs = logs_ret.ok_value
        logs.extend((channel, o) for o in channel_logs)

    repo = injector.get(AnalyticsInterface)
    analytics_ret = repo.bulk_get(list({o.analytics_id for _, o in logs}))
    if analytics_ret.is_err:
        return Result.err(analytics_ret.err_value)

    analytics = analytics_ret.ok_value
    media_map_ret = get_analytics_media_map_data([(MediaType(a.object_type.value), a.object_id) for a in analytics])
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    works: list[AdShareWorkDTO] = []
    for obj in analytics:
        work_logs = [(c, o) for c, o in logs if o.analytics_id == obj.id]
        media_type = MediaType(obj.object_type.value)
        media = media_map.get((media_type, obj.object_id))
        works.append(AdShareWorkDTO(
            media_type=media_type,
            ulid=media.ulid if media is not None else "",
            title=media.title if media is not None else "",
            play_count=len([o for _, o in work_logs if o.type == AdLogType.PLAY]),
            click_count=len([o for _, o in work_logs if o.type == AdLogType.CLICK]),
            amount=ad_work_share(sum(o.amount for _, o in work_logs)),
            channel=work_logs[0][0],
        ))

    return Result.ok(sorted(works, key=lambda w: -w.amount))


@Result.shield_exception()
def get_new_shares_data(month: date) -> Result[list[AdvertiseShareData], ValidateError]:
    _, end = month_range(month)
    if end > datetime.now(timezone.utc):
        return Result.err(ValidationError("Month not ended"))

    share_channel_repo = injector.get(AdvertiseShareChannelInterface)
    share_channel_ids_ret = share_channel_repo.get_ids(ShareChannelFilterOption(is_started=True), ShareChannelSortOption(), ShareChannelPageOption())
    if share_channel_ids_ret.is_err:
        return Result.err(share_channel_ids_ret.err_value)

    share_channel_ids = share_channel_ids_ret.ok_value
    share_channels_ret = share_channel_repo.bulk_get(share_channel_ids)
    if share_channels_ret.is_err:
        return Result.err(share_channels_ret.err_value)

    share_channels = share_channels_ret.ok_value
    started_at_map = {c.channel_id: c.started_at for c in share_channels if c.started_at is not None}
    channel_repo = injector.get(ChannelInterface)
    channels_ret = channel_repo.bulk_get(list(started_at_map))
    if channels_ret.is_err:
        return Result.err(channels_ret.err_value)

    channels = channels_ret.ok_value
    shares_ret = get_shares_data(ShareFilterOption())
    if shares_ret.is_err:
        return Result.err(shares_ret.err_value)

    shares = shares_ret.ok_value
    month_text = f"{month:%Y-%m}"
    closed_ids = {s.user_id for s in shares if s.month == month_text}
    user_ids = dict.fromkeys([c.owner.id for c in channels] + [s.user_id for s in shares])
    objs: list[AdvertiseShareData] = []
    for user_id in user_ids:
        if user_id in closed_ids:
            continue

        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is None or user.user.banned_at is not None:
            continue

        amount_ret = get_user_amount_data([c.id for c in channels if c.owner.id == user_id], started_at_map, month)
        if amount_ret.is_err:
            return Result.err(amount_ret.err_value)

        amount = amount_ret.ok_value
        seller_ret = get_payment_seller_data(user_id)
        if seller_ret.is_err:
            return Result.err(seller_ret.err_value)

        seller = seller_ret.ok_value
        balance = amount + sum(s.amount - s.transfer_amount for s in shares if s.user_id == user_id)
        transfer_amount = balance if balance >= AD_SHARE_MIN and seller is not None and seller.is_enabled else 0
        if amount == 0 and transfer_amount == 0:
            continue

        objs.append(AdvertiseShareData(
            id=0,
            user_id=user_id,
            external_id="",
            month=month_text,
            amount=amount,
            transfer_amount=transfer_amount,
            transferred_at=None,
        ))

    return Result.ok(objs)


@Result.shield_exception()
def get_waiting_shares_data() -> Result[list[AdvertiseShareData], FatalError]:
    shares_ret = get_shares_data(ShareFilterOption(is_transferred=False))
    if shares_ret.is_err:
        return Result.err(shares_ret.err_value)

    shares = shares_ret.ok_value
    return Result.ok([s for s in shares if s.transfer_amount > 0])


@Result.shield_exception()
def save_new_shares_data(month: date) -> Result[None, ValidateError]:
    objs_ret = get_new_shares_data(month)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    repo = injector.get(AdvertiseShareInterface)
    save_ret = repo.bulk_save(objs)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_transferred_share_data(share: AdvertiseShareData, provider: PaymentProvider, user_ulid: str, transfer: TransferSuccessData) -> Result[None, FatalError]:
    repo = injector.get(AdvertiseShareInterface)
    save_ret = repo.bulk_save([replace(share, external_id=transfer.external_id, transferred_at=transfer.balance.occurred_at)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    event_ret = save_payment_event_data(PaymentEventData(
        id=0,
        event_type=WebhookEventType.AD_SHARE_PAID,
        event_id=transfer.external_id,
        external_id=transfer.external_id,
        provider=provider,
        payload="",
        last_error="",
        attempts=0,
        occurred_at=transfer.balance.occurred_at,
        processed_at=datetime.min.replace(tzinfo=timezone.utc),
        content=AdSharePaidContentData(user_ulid=user_ulid, month=share.month, balance=transfer.balance),
    ))
    if event_ret.is_err:
        return Result.err(event_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def transfer_share_data(share: AdvertiseShareData) -> Result[bool, FatalError]:
    user_ret = get_user_data(user_id=share.user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    seller_ret = get_payment_seller_data(share.user_id)
    if seller_ret.is_err:
        return Result.err(seller_ret.err_value)

    seller = seller_ret.ok_value
    if user is None or user.user.banned_at is not None or seller is None or not seller.is_enabled:
        log.warning("not transferable", user_id=share.user_id, month=share.month)
        return Result.ok(False)

    user_ulid = user.user.ulid
    group = f"ad_share:{user_ulid}:{share.month}"
    payment = injector.get(dict[PaymentProvider, PaymentInterface])[seller.provider]
    transfer_ret = payment.create_transfer(TransferData(
        seller_external_id=seller.external_id,
        amount=share.transfer_amount,
        currency=Currency.JPY,
        group=group,
        idempotency_key=f"{group}:{localdate()}",
    ))
    if transfer_ret.is_err:
        return Result.err(transfer_ret.err_value)

    transfer = transfer_ret.ok_value
    if isinstance(transfer, TransferFailedData):
        log.error("transfer failed", user_id=share.user_id, month=share.month, error=transfer.error.value)
        return Result.ok(False)

    save_ret = atomic_result(lambda: save_transferred_share_data(share, seller.provider, user_ulid, transfer))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(True)

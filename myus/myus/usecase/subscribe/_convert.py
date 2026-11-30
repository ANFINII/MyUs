from dataclasses import replace
from myus.domain.channel.data import ChannelData
from myus.domain.channel.interface import ChannelInterface
from myus.domain.subscribe.data import SubscribeData
from myus.domain.subscribe.interface import FilterOption, SubscribeInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric
from ..analytics._convert import save_analytics_count_data


@Result.shield_exception()
def save_subscribe_data(user_id: int, channel: ChannelData, subscribe: SubscribeData | None, is_subscribe: bool) -> Result[int, FatalError]:
    channel_repo = injector.get(ChannelInterface)
    repo = injector.get(SubscribeInterface)
    if subscribe is None:
        save_ret = repo.bulk_save([SubscribeData(
            id=0,
            user_id=user_id,
            channel_id=channel.id,
            is_active=is_subscribe,
        )])
    else:
        updated_subscribe = replace(subscribe, is_active=is_subscribe)
        save_ret = repo.bulk_save([updated_subscribe])

    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    is_active = subscribe.is_active if subscribe is not None else False
    if is_active != is_subscribe:
        metric = AnalyticsMetric.SUBSCRIBE if is_subscribe else AnalyticsMetric.UNSUBSCRIBE
        analytics_ret = save_analytics_count_data(channel.owner.id, AnalyticsObjectType.CHANNEL, channel.id, metric)
        if analytics_ret.is_err:
            return Result.err(analytics_ret.err_value)

    count_ret = repo.count(FilterOption(channel_id=channel.id, is_active=True))
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    count = count_ret.ok_value
    channel_count_ret = channel_repo.save_subscriber_count(channel.id, count)
    if channel_count_ret.is_err:
        return Result.err(channel_count_ret.err_value)

    return Result.ok(count)

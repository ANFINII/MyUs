from myus.db.models.analytics import ChannelView
from myus.domain.analytics.channel_view.data import ChannelViewData


def convert_data(obj: ChannelView) -> ChannelViewData:
    return ChannelViewData(
        id=obj.id,
        user_id=obj.user_id,
        channel_id=obj.channel_id,
        viewed_on=obj.viewed_on,
    )


def marshal_data(data: ChannelViewData) -> ChannelView:
    return ChannelView(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        channel_id=data.channel_id,
        viewed_on=data.viewed_on,
    )

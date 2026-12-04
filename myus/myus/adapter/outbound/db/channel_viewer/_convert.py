from myus.db.models.channel import ChannelViewer
from myus.domain.channel_viewer.data import ChannelViewerData


def convert_data(obj: ChannelViewer) -> ChannelViewerData:
    return ChannelViewerData(
        id=obj.id,
        user_id=obj.user_id,
        channel_id=obj.channel_id,
        last_viewed_on=obj.last_viewed_on,
    )


def marshal_data(data: ChannelViewerData) -> ChannelViewer:
    return ChannelViewer(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        channel_id=data.channel_id,
        last_viewed_on=data.last_viewed_on,
    )

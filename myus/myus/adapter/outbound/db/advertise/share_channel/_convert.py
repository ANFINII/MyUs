from myus.db.models.advertise import AdvertiseShareChannel
from myus.domain.advertise.share_channel.data import AdvertiseShareChannelData


def convert_data(obj: AdvertiseShareChannel) -> AdvertiseShareChannelData:
    return AdvertiseShareChannelData(
        id=obj.id,
        channel_id=obj.channel_id,
        started_at=obj.started_at,
        created_at=obj.created_at,
    )


def marshal_data(data: AdvertiseShareChannelData) -> AdvertiseShareChannel:
    return AdvertiseShareChannel(
        id=data.id if data.id != 0 else None,
        channel_id=data.channel_id,
        started_at=data.started_at,
    )

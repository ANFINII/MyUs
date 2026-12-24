from myus.db.models.advertise import AdvertiseShareChannel
from myus.domain.advertise.share_channel.data import AdvertiseShareChannelData


def convert_data(obj: AdvertiseShareChannel) -> AdvertiseShareChannelData:
    return AdvertiseShareChannelData(
        id=obj.id,
        channel_id=obj.channel_id,
        approved_at=obj.approved_at,
        created_at=obj.created_at,
    )

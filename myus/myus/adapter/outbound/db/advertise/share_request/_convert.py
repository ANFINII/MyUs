from myus.db.models.advertise import AdvertiseShareRequest
from myus.domain.advertise.share_request.data import AdvertiseShareRequestData


def convert_data(obj: AdvertiseShareRequest) -> AdvertiseShareRequestData:
    return AdvertiseShareRequestData(
        id=obj.id,
        channel_id=obj.channel_id,
        approved_at=obj.approved_at,
        created_at=obj.created_at,
    )

from myus.db.models.advertise import AdvertiseShare
from myus.domain.advertise.share.data import AdvertiseShareData


def convert_data(obj: AdvertiseShare) -> AdvertiseShareData:
    return AdvertiseShareData(
        id=obj.id,
        user_id=obj.user_id,
        external_id=obj.external_id,
        month=obj.month,
        amount=obj.amount,
        transfer_amount=obj.transfer_amount,
        transferred_at=obj.transferred_at,
    )


def marshal_data(data: AdvertiseShareData) -> AdvertiseShare:
    return AdvertiseShare(
        id=data.id if data.id != 0 else None,
        user_id=data.user_id,
        external_id=data.external_id,
        month=data.month,
        amount=data.amount,
        transfer_amount=data.transfer_amount,
        transferred_at=data.transferred_at,
    )

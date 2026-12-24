from myus.db.models.log import AdvertiseLog
from myus.domain.advertise.log.data import AdvertiseLogData
from myus.utils.enum.advertise import AdLogSource, AdLogType


def convert_data(obj: AdvertiseLog) -> AdvertiseLogData:
    return AdvertiseLogData(
        id=obj.id,
        advertise_id=obj.advertise_id,
        analytics_id=obj.analytics_id,
        user_id=obj.user_id,
        type=AdLogType(obj.type),
        source=AdLogSource(obj.source),
        ip_address=obj.ip_address,
        amount=obj.amount,
        created_at=obj.created_at,
    )


def marshal_data(data: AdvertiseLogData) -> AdvertiseLog:
    return AdvertiseLog(
        id=data.id if data.id != 0 else None,
        advertise_id=data.advertise_id,
        analytics_id=data.analytics_id,
        user_id=data.user_id,
        type=data.type.value,
        source=data.source.value,
        ip_address=data.ip_address,
        amount=data.amount,
        created_at=data.created_at,
    )

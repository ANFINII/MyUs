from myus.db.models.analytics import AccessLog
from myus.domain.access_log.data import AccessLogData
from myus.utils.enum.access_log import AccessType


def convert_data(obj: AccessLog) -> AccessLogData:
    return AccessLogData(
        id=obj.id,
        type=AccessType(obj.type),
        type_id=obj.type_id,
        ip_address=obj.ip_address,
        updated_at=obj.updated_at,
    )


def marshal_data(data: AccessLogData) -> AccessLog:
    return AccessLog(
        id=data.id if data.id != 0 else None,
        ip_address=data.ip_address,
        type=data.type.value,
        type_id=data.type_id,
        updated_at=data.updated_at,
    )

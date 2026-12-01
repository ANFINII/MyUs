from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.access_log import AccessType


@dataclass(frozen=True, slots=True)
class AccessLogData:
    id: int
    type_id: int
    ip_address: str
    type: AccessType
    updated_at: datetime

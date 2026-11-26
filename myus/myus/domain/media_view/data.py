from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class MediaViewData:
    id: int
    media_type: MediaType
    category_id: int
    region: Region | None
    created_at: datetime

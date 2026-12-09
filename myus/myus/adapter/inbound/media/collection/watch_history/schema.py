from datetime import datetime
from pydantic import BaseModel
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.utils.enum.media import MediaType
from ....common.schema import Limit, Offset


class WatchHistoryIn(BaseModel):
    media_type: MediaType | None = None
    limit: Limit = MEDIA_PAGE_SIZE
    offset: Offset = 0


class WatchHistoryDeleteIn(BaseModel):
    ids: list[int]


class WatchHistoryOut(BaseModel):
    id: int
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    channel_name: str
    watched_at: datetime


class WatchHistoryListOut(BaseModel):
    total: int
    items: list[WatchHistoryOut]

from datetime import date
from typing import Annotated
from ninja import UploadedFile
from pydantic import BaseModel, BeforeValidator, Field
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.utils.enum.error import ErrorType
from myus.utils.enum.media import MediaColumn, MediaPeriod, MediaSort


MAX_LIMIT = 100
MAX_OFFSET = 10000
TITLE_MAX_LENGTH = 100
URL_MAX_LENGTH = 500

Limit = Annotated[int, Field(ge=1, le=MAX_LIMIT)]
Offset = Annotated[int, Field(ge=0, le=MAX_OFFSET)]
Title = Annotated[str, Field(max_length=TITLE_MAX_LENGTH)]
Url = Annotated[str, Field(max_length=URL_MAX_LENGTH)]
UploadedFiles = list[UploadedFile]


class SearchIn(BaseModel):
    channel: str = ""
    category: str = ""
    search: str = ""
    sort: MediaSort = MediaSort.LATEST
    period: MediaPeriod | None = None
    column: MediaColumn | None = None
    limit: Limit = MEDIA_PAGE_SIZE
    offset: Offset = 0
    is_asc: bool = False
    is_subscribed: bool = False
    is_paid: bool | None = None
    is_limited: bool | None = None
    is_published: bool | None = None


class BulkDeleteIn(BaseModel):
    ulids: list[str]


class ErrorOut(BaseModel):
    type: ErrorType
    message: str


class SuccessOut(BaseModel):
    message: str


def empty_none(value: object) -> object:
    return None if value == "" else value


FormDate = Annotated[date | None, BeforeValidator(empty_none), Field(default=None)]

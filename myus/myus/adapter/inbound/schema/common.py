from datetime import date
from enum import StrEnum
from typing import Annotated
from pydantic import BaseModel, BeforeValidator, Field


class ErrorType(StrEnum):
    UNAUTHENTICATED = "UNAUTHENTICATED"
    FORBIDDEN = "FORBIDDEN"
    NOT_FOUND = "NOT_FOUND"
    VALIDATION = "VALIDATION"
    INTERNAL = "INTERNAL"


class ErrorOut(BaseModel):
    type: ErrorType
    message: str


class SuccessOut(BaseModel):
    message: str


MAX_LIMIT = 50
MAX_OFFSET = 10000
TITLE_MAX_LENGTH = 100
URL_MAX_LENGTH = 500

Limit = Annotated[int, Field(ge=1, le=MAX_LIMIT)]
Offset = Annotated[int, Field(ge=0, le=MAX_OFFSET)]
Title = Annotated[str, Field(max_length=TITLE_MAX_LENGTH)]
Url = Annotated[str, Field(max_length=URL_MAX_LENGTH)]
OptionalDate = Annotated[date | None, BeforeValidator(lambda v: v or None)]

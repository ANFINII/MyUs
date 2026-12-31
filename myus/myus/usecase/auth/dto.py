from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType


@dataclass(frozen=True, slots=True)
class SignupDTO:
    token: str
    email: str
    username: str
    nickname: str
    last_name: str
    first_name: str
    password1: str
    password2: str
    year: int
    month: int
    day: int
    gender: GenderType
    country: Country


@dataclass(frozen=True, slots=True)
class EmailChangeDTO:
    user_id: int
    email: str
    jti: str
    expires_at: datetime


@dataclass(frozen=True, slots=True)
class PasswordChangeDTO:
    old_password: str
    password1: str
    password2: str


@dataclass(frozen=True, slots=True)
class PasswordResetDTO:
    token: str
    password1: str
    password2: str

from dataclasses import dataclass
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType


@dataclass(frozen=True, slots=True)
class SignupDTO:
    token: str
    email: str
    username: str
    nickname: str
    password1: str
    password2: str
    last_name: str
    first_name: str
    year: int
    month: int
    day: int
    gender: GenderType
    country: Country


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

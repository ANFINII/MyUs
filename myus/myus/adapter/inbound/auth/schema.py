from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.i18n import Country, Locale
from myus.utils.enum.user import GenderType


class LoginIn(BaseModel):
    username: str
    password: str


class SignupEmailIn(BaseModel):
    email: str
    locale: Locale


class SignupIn(BaseModel):
    token: str
    email: Annotated[str, Field(max_length=255)]
    username: str
    nickname: Annotated[str, Field(max_length=80)]
    last_name: Annotated[str, Field(max_length=50)]
    first_name: Annotated[str, Field(max_length=50)]
    password1: str
    password2: str
    year: int
    month: int
    day: int
    gender: GenderType
    country: Country


class SignupVerifyOut(BaseModel):
    email: str


class EmailChangeSendIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    password: str
    locale: Locale


class EmailChangeVerifyOut(BaseModel):
    email: str


class EmailChangeIn(BaseModel):
    token: str


class PasswordChangeIn(BaseModel):
    old_password: str
    password1: str
    password2: str


class PasswordResetEmailIn(BaseModel):
    email: str
    locale: Locale


class PasswordResetIn(BaseModel):
    token: str
    password1: str
    password2: str


class PasswordResetVerifyOut(BaseModel):
    email: str


class WithdrawalIn(BaseModel):
    password: str

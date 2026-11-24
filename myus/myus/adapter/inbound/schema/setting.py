from datetime import date
from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType, PlayerColor, BarColor


class SettingProfileIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    username: str
    nickname: Annotated[str, Field(max_length=80)]
    last_name: Annotated[str, Field(max_length=50)]
    first_name: Annotated[str, Field(max_length=50)]
    gender: GenderType
    year: int
    month: int
    day: int
    phone: Annotated[str, Field(max_length=15)]
    country: Country
    postal_code: Annotated[str, Field(max_length=255)]
    prefecture: Annotated[str, Field(max_length=255)]
    city: Annotated[str, Field(max_length=255)]
    street: Annotated[str, Field(max_length=255)]
    introduction: str


class SettingMyPageIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    measurement_id: Annotated[str, Field(max_length=20)]
    content: str


class SettingCustomIn(BaseModel):
    player_color: PlayerColor
    bar_color: BarColor
    is_advertise: bool


class SettingNotificationIn(BaseModel):
    is_video: bool
    is_audio: bool
    is_blog: bool
    is_comic: bool
    is_picture: bool
    is_chat: bool
    is_follow: bool
    is_reply: bool
    is_like: bool
    is_views: bool


class SettingProfileOut(BaseModel):
    avatar: str
    email: str
    username: str
    nickname: str
    last_name: str
    first_name: str
    year: int
    month: int
    day: int
    gender: str
    phone: str
    country: Country
    postal_code: str
    prefecture: str
    city: str
    street: str
    introduction: str


class SettingMyPageOut(BaseModel):
    banner: str
    ulid: str
    nickname: str
    email: str
    content: str
    follower_count: int
    following_count: int
    measurement_id: str
    plan: str
    plan_start_date: date | None
    plan_end_date: date | None


class SettingCustomOut(BaseModel):
    player_color: PlayerColor
    bar_color: BarColor
    plan: str
    is_advertise: bool


class SettingNotificationOut(BaseModel):
    is_video: bool
    is_audio: bool
    is_blog: bool
    is_comic: bool
    is_picture: bool
    is_chat: bool
    is_follow: bool
    is_reply: bool
    is_like: bool
    is_views: bool

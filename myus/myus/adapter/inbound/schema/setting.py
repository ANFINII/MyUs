from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType, BarColor, PlayerColor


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


class SettingMypageIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    bio: str
    measurement_id: Annotated[str, Field(max_length=20)]


class SettingCustomIn(BaseModel):
    bar_color: BarColor
    player_color: PlayerColor
    is_ad_shown: bool


class SettingCustomAiIn(BaseModel):
    provider: AiProvider
    api_key: Annotated[str, Field(max_length=500)]


class SettingNotificationIn(BaseModel):
    is_video: bool
    is_audio: bool
    is_blog: bool
    is_comic: bool
    is_picture: bool
    is_chat: bool
    is_follow: bool
    is_reply: bool
    is_mention: bool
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


class SettingMypageOut(BaseModel):
    ulid: str
    banner: str
    email: str
    bio: str
    measurement_id: str
    follower_count: int
    following_count: int
    plan: str
    plan_started_at: datetime | None
    plan_ends_at: datetime | None


class SettingCustomOut(BaseModel):
    plan: str
    bar_color: BarColor
    player_color: PlayerColor
    is_ad_shown: bool
    ai_provider: AiProvider | None
    ai_key_suffix: str


class SettingNotificationOut(BaseModel):
    is_video: bool
    is_audio: bool
    is_blog: bool
    is_comic: bool
    is_picture: bool
    is_chat: bool
    is_follow: bool
    is_reply: bool
    is_mention: bool
    is_like: bool
    is_views: bool

from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.notification import NotificationSound
from myus.utils.enum.user import GenderType, BarColor, AudioBarColor, PlayerColor


class UserProfileIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    username: str
    nickname: Annotated[str, Field(max_length=80)]
    last_name: Annotated[str, Field(max_length=50)]
    first_name: Annotated[str, Field(max_length=50)]
    year: int
    month: int
    day: int
    gender: GenderType
    phone: Annotated[str, Field(max_length=15)]
    country: Country
    postal_code: Annotated[str, Field(max_length=255)]
    prefecture: Annotated[str, Field(max_length=255)]
    city: Annotated[str, Field(max_length=255)]
    street: Annotated[str, Field(max_length=255)]


class UserProfileOut(BaseModel):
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


class UserMypageIn(BaseModel):
    email: Annotated[str, Field(max_length=255)]
    bio: str


class UserMypageOut(BaseModel):
    ulid: str
    banner: str
    email: str
    bio: str
    follower_count: int
    followee_count: int
    plan: str
    plan_started_at: datetime | None
    plan_ends_at: datetime | None


class UserCustomIn(BaseModel):
    bar_color: BarColor
    audio_bar_color: AudioBarColor
    player_color: PlayerColor
    ai_provider: AiProvider | None
    is_ad_shown: bool
    is_search_tag_shown: bool
    is_history_saved: bool


class UserCustomAiIn(BaseModel):
    provider: AiProvider
    api_key: Annotated[str, Field(max_length=500)]


class UserCustomAiDeleteIn(BaseModel):
    provider: AiProvider


class UserCustomAiOut(BaseModel):
    provider: AiProvider
    key_suffix: str


class UserCustomOut(BaseModel):
    plan: str
    bar_color: BarColor
    audio_bar_color: AudioBarColor
    player_color: PlayerColor
    ai_provider: AiProvider | None
    is_ad_shown: bool
    is_search_tag_shown: bool
    is_history_saved: bool
    ais: list[UserCustomAiOut]


class UserNotificationIn(BaseModel):
    sound: NotificationSound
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
    is_relation: bool


class UserNotificationOut(BaseModel):
    sound: NotificationSound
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
    is_relation: bool

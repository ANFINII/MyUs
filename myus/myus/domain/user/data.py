from dataclasses import dataclass
from datetime import date, datetime
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.notification import NotificationSound
from myus.utils.enum.user import BarColor, AudioBarColor, PlayerColor


@dataclass(frozen=True, slots=True)
class UserAllData:
    user: UserData
    profile: UserProfileData
    mypage: UserMypageData
    custom: UserCustomData
    notification: UserNotificationData
    user_plan: UserPlanData


@dataclass(frozen=True, slots=True)
class UserData:
    id: int
    ulid: str
    avatar: str
    password: str
    email: str
    username: str
    nickname: str
    is_active: bool
    is_staff: bool
    joined_at: datetime
    banned_at: datetime | None


@dataclass(frozen=True, slots=True)
class UserProfileData:
    last_name: str
    first_name: str
    born_on: date
    gender: str
    phone: str
    country: Country
    postal_code: str
    prefecture: str
    city: str
    street: str


@dataclass(frozen=True, slots=True)
class UserMypageData:
    banner: str
    email: str
    bio: str
    follower_count: int
    followee_count: int


@dataclass(frozen=True, slots=True)
class UserCustomData:
    bar_color: BarColor
    audio_bar_color: AudioBarColor
    player_color: PlayerColor
    ai_provider: AiProvider | None
    is_ad_shown: bool
    is_search_tag_shown: bool
    is_history_saved: bool
    ais: list[UserCustomAiData]


@dataclass(frozen=True, slots=True)
class UserCustomAiData:
    provider: AiProvider
    encrypted_key: str
    key_suffix: str


@dataclass(frozen=True, slots=True)
class UserNotificationData:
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


@dataclass(frozen=True, slots=True)
class UserPlanData:
    plan: str
    is_paid: bool
    started_at: datetime | None
    ends_at: datetime | None

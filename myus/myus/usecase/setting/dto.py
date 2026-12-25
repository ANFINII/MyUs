from dataclasses import dataclass
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.notification import NotificationSound
from myus.utils.enum.user import GenderType, BarColor, AudioBarColor, PlayerColor


@dataclass(frozen=True, slots=True)
class UserProfileDTO:
    email: str
    username: str
    nickname: str
    last_name: str
    first_name: str
    year: int
    month: int
    day: int
    gender: GenderType
    phone: str
    country: Country
    postal_code: str
    prefecture: str
    city: str
    street: str


@dataclass(frozen=True, slots=True)
class UserMypageDTO:
    email: str
    bio: str


@dataclass(frozen=True, slots=True)
class UserCustomDTO:
    bar_color: BarColor
    audio_bar_color: AudioBarColor
    player_color: PlayerColor
    ai_provider: AiProvider | None
    is_ad_shown: bool
    is_search_tag_shown: bool
    is_history_saved: bool


@dataclass(frozen=True, slots=True)
class UserNotificationDTO:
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

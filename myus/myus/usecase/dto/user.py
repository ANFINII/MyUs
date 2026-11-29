from dataclasses import dataclass
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType, BarColor, PlayerColor


@dataclass(frozen=True, slots=True)
class AuthorDTO:
    avatar: str
    ulid: str
    nickname: str
    follower_count: int


@dataclass(frozen=True, slots=True)
class MediaUserDTO:
    is_like: bool
    is_subscribe: bool
    is_watch_later: bool


@dataclass(frozen=True, slots=True)
class LikeDTO:
    is_like: bool
    like_count: int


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


@dataclass(frozen=True, slots=True)
class SettingProfileDTO:
    email: str
    username: str
    nickname: str
    last_name: str
    first_name: str
    gender: GenderType
    year: int
    month: int
    day: int
    phone: str
    country: Country
    postal_code: str
    prefecture: str
    city: str
    street: str


@dataclass(frozen=True, slots=True)
class SettingMypageDTO:
    email: str
    bio: str
    measurement_id: str


@dataclass(frozen=True, slots=True)
class SettingCustomDTO:
    bar_color: BarColor
    player_color: PlayerColor
    is_ad_shown: bool


@dataclass(frozen=True, slots=True)
class SettingNotificationDTO:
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


@dataclass(frozen=True, slots=True)
class SearchTagDTO:
    name: str
    sequence: int

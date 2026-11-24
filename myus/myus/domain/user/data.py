from dataclasses import dataclass
from datetime import date, datetime
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import PlayerColor, BarColor


@dataclass(frozen=True, slots=True)
class UserAllData:
    user: UserData
    profile: ProfileData
    mypage: MyPageData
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
    date_joined: datetime


@dataclass(frozen=True, slots=True)
class ProfileData:
    last_name: str
    first_name: str
    gender: str
    birthday: date
    phone: str
    country: Country
    postal_code: str
    prefecture: str
    city: str
    street: str
    introduction: str


@dataclass(frozen=True, slots=True)
class MyPageData:
    banner: str
    email: str
    content: str
    follower_count: int
    following_count: int
    measurement_id: str


@dataclass(frozen=True, slots=True)
class UserCustomData:
    player_color: PlayerColor
    bar_color: BarColor
    is_advertise: bool


@dataclass(frozen=True, slots=True)
class UserNotificationData:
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


@dataclass(frozen=True, slots=True)
class UserPlanData:
    plan: str
    is_paid: bool
    start_date: date | None
    end_date: date | None

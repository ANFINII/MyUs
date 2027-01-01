from typing import Annotated
from pydantic import BaseModel, Field
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import SoundMode
from myus.utils.enum.user import BarColor, AudioBarColor, PlayerColor, FollowSort
from ..common.schema import Limit, Offset
from ..payment.schema import MoneyOut


class UserOut(BaseModel):
    ulid: str
    avatar: str
    nickname: str
    bar_color: BarColor
    audio_bar_color: AudioBarColor
    player_color: PlayerColor
    ai_provider: AiProvider | None
    sound_mode: SoundMode
    is_search_tag_shown: bool
    is_active: bool
    is_staff: bool
    is_ai_connected: bool
    ai_providers: list[AiProvider]


class AuthorOut(BaseModel):
    ulid: str
    avatar: str
    nickname: str
    follower_count: int


class MediaUserOut(BaseModel):
    is_like: bool
    is_subscribe: bool
    is_member: bool


class SearchTagIn(BaseModel):
    name: Annotated[str, Field(max_length=30)]
    sequence: int


class SearchTagOut(BaseModel):
    name: str
    sequence: int


class FollowIn(BaseModel):
    ulid: str
    is_follow: bool


class FollowSearchIn(BaseModel):
    search: str = ""
    sort: FollowSort = FollowSort.LATEST
    limit: Limit = MEDIA_PAGE_SIZE
    offset: Offset = 0
    is_mutual: bool = False


class FollowUserOut(BaseModel):
    ulid: str
    avatar: str
    nickname: str
    bio: str
    follower_count: int
    followee_count: int


class FollowListOut(BaseModel):
    total: int
    items: list[FollowUserOut]


class FollowOut(BaseModel):
    follower_count: int
    is_follow: bool


class NotificationIn(BaseModel):
    ulid: str


class NotificationUserOut(BaseModel):
    ulid: str
    avatar: str
    nickname: str


class NotificationContentOut(BaseModel):
    id: int
    ulid: str
    media_type: MediaType | None
    media_ulid: str
    thread_ulid: str
    title: str
    child_title: str
    text: str
    view_count: int
    price: MoneyOut | None


class NotificationItemOut(BaseModel):
    ulid: str
    object_type: str
    type_no: int
    type_name: str
    is_confirmed: bool
    sender: NotificationUserOut
    receiver: NotificationUserOut
    content_object: NotificationContentOut


class NotificationOut(BaseModel):
    count: int
    items: list[NotificationItemOut]

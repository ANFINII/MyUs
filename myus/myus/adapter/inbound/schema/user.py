from typing import Annotated
from pydantic import BaseModel, Field
from myus.utils.enum.media import MediaType
from myus.utils.enum.user import BarColor, PlayerColor


class UserOut(BaseModel):
    avatar: str
    ulid: str
    nickname: str
    bar_color: BarColor
    player_color: PlayerColor
    is_active: bool
    is_staff: bool
    is_video_ad_off: bool
    is_ai_connected: bool


class AuthorOut(BaseModel):
    avatar: str
    ulid: str
    nickname: str
    follower_count: int


class MediaUserOut(BaseModel):
    is_like: bool
    is_subscribe: bool
    is_watch_later: bool


class SearchTagIn(BaseModel):
    name: Annotated[str, Field(max_length=30)]
    sequence: int


class SearchTagOut(BaseModel):
    name: str
    sequence: int


class LikeOut(BaseModel):
    is_like: bool
    like_count: int


class LikeMediaIn(BaseModel):
    ulid: str
    media_type: MediaType


class LikeCommentIn(BaseModel):
    ulid: str

from datetime import datetime
from pydantic import BaseModel
from ..channel.schema import ChannelOut
from ..media.main.audio.schema import AudioOut
from ..media.main.blog.schema import BlogOut
from ..media.main.chat.schema import ChatOut
from ..media.main.comic.schema import ComicOut
from ..media.main.picture.schema import PictureOut
from ..media.main.video.schema import VideoOut


class UserpageOut(BaseModel):
    avatar: str
    banner: str
    nickname: str
    email: str
    bio: str
    follower_count: int
    followee_count: int
    joined_at: datetime
    is_follow: bool
    subscribe_channel_ulids: list[str]
    channels: list[ChannelOut]


class UserpageMediaOut(BaseModel):
    videos: list[VideoOut]
    audios: list[AudioOut]
    blogs: list[BlogOut]
    comics: list[ComicOut]
    pictures: list[PictureOut]
    chats: list[ChatOut]

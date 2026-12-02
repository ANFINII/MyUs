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
    subscribe_channel_ulids: list[str]
    avatar: str
    banner: str
    email: str
    nickname: str
    bio: str
    follower_count: int
    followee_count: int
    is_follow: bool
    joined_at: datetime
    channels: list[ChannelOut]


class UserpageMediaOut(BaseModel):
    videos: list[VideoOut]
    audios: list[AudioOut]
    blogs: list[BlogOut]
    comics: list[ComicOut]
    pictures: list[PictureOut]
    chats: list[ChatOut]

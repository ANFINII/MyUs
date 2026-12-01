from datetime import datetime
from pydantic import BaseModel
from ..channel.schema import ChannelOut
from ..media.schema import VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut


class UserpageOut(BaseModel):
    avatar: str
    banner: str
    nickname: str
    email: str
    bio: str
    joined_at: datetime
    follower_count: int
    followee_count: int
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

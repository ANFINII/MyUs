from enum import Enum


class ImageUpload(str, Enum):
    USER = "user"
    MYPAGE = "mypage"
    CHANNEL = "channel"
    VIDEO = "video"
    AUDIO = "audio"
    BLOG = "blog"
    COMIC = "comic"
    COMIC_PAGE = "comic_page"
    PICTURE = "picture"
    CHAT = "chat"
    QUIP = "quip"
    ADVERTISE = "advertise"


class MediaUpload(str, Enum):
    VIDEO = "video"
    AUDIO = "audio"
    HIRES = "hires"
    ADVERTISE = "advertise"

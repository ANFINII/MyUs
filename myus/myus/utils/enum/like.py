from enum import Enum


class LikeObjectType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"
    COMMENT = "Comment"
    QUIP = "Quip"

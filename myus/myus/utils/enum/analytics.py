from enum import Enum


class AnalyticsObjectType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"
    CHANNEL = "Channel"
    USER = "User"


class AnalyticsMetric(str, Enum):
    VIEW = "View"
    LIKE = "Like"
    UNLIKE = "Unlike"
    COMMENT = "Comment"
    SUBSCRIBE = "Subscribe"
    UNSUBSCRIBE = "Unsubscribe"
    FOLLOW = "Follow"
    UNFOLLOW = "Unfollow"

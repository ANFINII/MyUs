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
    IMPRESSION = "Impression"
    VIEW = "View"
    VIEW_HOUR = "ViewHour"
    NEW_VIEWER = "NewViewer"
    RETURNING_VIEWER = "ReturningViewer"
    WATCH = "Watch"
    RETENTION = "Retention"
    LIKE = "Like"
    UNLIKE = "Unlike"
    COMMENT = "Comment"
    SUBSCRIBE = "Subscribe"
    UNSUBSCRIBE = "Unsubscribe"
    FOLLOW = "Follow"
    UNFOLLOW = "Unfollow"


class AnalyticsSource(str, Enum):
    HOME = "Home"
    SEARCH = "Search"
    USERPAGE = "Userpage"
    COLLECTION = "Collection"
    SERIES = "Series"
    PLAYLIST = "Playlist"
    WATCH_LATER = "WatchLater"
    RELATION = "Relation"
    OTHER = "Other"
    EXTERNAL = "External"
    DIRECT = "Direct"


class AnalyticsAiTarget(str, Enum):
    ALL = "All"
    MEDIA = "Media"
    COMPARE = "Compare"


class AnalyticsCompareMetric(str, Enum):
    VIEW = "View"
    LIKE = "Like"
    WATCH = "Watch"


class AnalyticsPeriod(int, Enum):
    WEEK = 7
    MONTH = 28
    QUARTER = 90
    YEAR = 365

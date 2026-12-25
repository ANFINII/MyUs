from enum import Enum


class MediaType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"


class MediaSort(str, Enum):
    LATEST = "Latest"
    RECOMMEND = "Recommend"
    TRENDING = "Trending"


class VideoType(str, Enum):
    NORMAL = "Normal"
    LIVE = "Live"
    SHORT = "Short"


class LiveStatus(str, Enum):
    SCHEDULED = "Scheduled"
    LIVE = "Live"
    ENDED = "Ended"


class LiveStopReason(str, Enum):
    NONE = ""
    LIMIT = "Limit"
    RESOLUTION = "Resolution"
    PLAN = "Plan"
    ADMIN = "Admin"


class CommentTypeNo(int, Enum):
    VIDEO = 1
    AUDIO = 2
    BLOG = 3
    COMIC = 4
    PICTURE = 5


class CommentType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"


class EncodeStatus(str, Enum):
    ENCODING = "Encoding"
    UPGRADING = "Upgrading"
    DONE = "Done"
    FAILED = "Failed"
    LOW_BIT_RATE = "LowBitRate"

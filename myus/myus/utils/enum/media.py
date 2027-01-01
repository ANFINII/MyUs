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


class MediaPeriod(str, Enum):
    TODAY = "Today"
    WEEK = "Week"
    MONTH = "Month"
    YEAR = "Year"


class RankingPeriod(str, Enum):
    WEEKLY = "Weekly"
    MONTHLY = "Monthly"
    YEARLY = "Yearly"


class MediaColumn(str, Enum):
    TITLE = "Title"
    VIEW_COUNT = "ViewCount"
    LIKE_COUNT = "LikeCount"
    THREAD_TOTAL = "ThreadTotal"
    JOINED_TOTAL = "JoinedTotal"
    ENDS_ON = "EndsOn"
    IS_PUBLISHED = "IsPublished"
    PUBLISHED_AT = "PublishedAt"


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

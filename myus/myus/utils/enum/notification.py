from enum import Enum


class NotificationType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"
    FOLLOW = "Follow"
    LIKE = "Like"
    REPLY = "Reply"
    VIEWS = "Views"
    EXTEND = "Extend"
    RELATION = "Relation"
    MENTION = "Mention"
    EXPIRE = "Expire"
    PRICE_UP = "PriceUp"
    PRICE_DOWN = "PriceDown"
    REPOST = "Repost"


class NotificationTypeNo(int, Enum):
    VIDEO = 1
    AUDIO = 2
    BLOG = 3
    COMIC = 4
    PICTURE = 5
    CHAT = 6
    FOLLOW = 7
    LIKE = 8
    REPLY = 9
    VIEWS = 10
    EXTEND = 11
    RELATION = 12
    MENTION = 13
    EXPIRE = 14
    PRICE_UP = 15
    PRICE_DOWN = 16
    REPOST = 17


class NotificationObjectType(str, Enum):
    VIDEO = "Video"
    AUDIO = "Audio"
    BLOG = "Blog"
    COMIC = "Comic"
    PICTURE = "Picture"
    CHAT = "Chat"
    FOLLOW = "Follow"
    COMMENT = "Comment"
    MESSAGE = "Message"
    QUIP = "Quip"
    PRICE = "Price"


class NotificationSound(str, Enum):
    OFF = "Off"
    MENTION = "Mention"
    NOTIFICATION = "Notification"
    ALL = "All"

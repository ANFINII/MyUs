from enum import Enum


class AdvertiseType(str, Enum):
    ALL = "All"
    ONE = "One"


class AdvertiseStatus(str, Enum):
    PENDING = "Pending"
    ACTIVE = "Active"


class AdvertiseFormat(str, Enum):
    IMAGE = "Image"
    SHORT = "Short"
    LONG = "Long"
    EXTENDED = "Extended"

from enum import Enum


class AdsType(str, Enum):
    ALL = "All"
    ONE = "One"


class AdsStatus(str, Enum):
    PENDING = "Pending"
    ACTIVE = "Active"
    CANCELED = "Canceled"


class AdsFormat(str, Enum):
    IMAGE = "Image"
    VIDEO = "Video"

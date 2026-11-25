from enum import Enum


class AdvertiseType(str, Enum):
    ALL = "All"
    ONE = "One"


class AdvertiseStatus(str, Enum):
    PENDING = "Pending"
    ACTIVE = "Active"
    CANCELED = "Canceled"


class AdvertiseFormat(str, Enum):
    IMAGE = "Image"
    VIDEO = "Video"

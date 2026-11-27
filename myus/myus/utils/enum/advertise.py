from enum import Enum


class AdType(str, Enum):
    ALL = "All"
    ONE = "One"


class AdStatus(str, Enum):
    PENDING = "Pending"
    ACTIVE = "Active"
    CANCELED = "Canceled"


class AdFormat(str, Enum):
    IMAGE = "Image"
    VIDEO = "Video"

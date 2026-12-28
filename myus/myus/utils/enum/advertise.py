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


class AdGender(str, Enum):
    ALL = "All"
    MALE = "Male"
    FEMALE = "Female"


class AdShareStatus(str, Enum):
    DISABLED = "Disabled"
    ENABLED = "Enabled"
    STOPPED = "Stopped"


class AdLogType(str, Enum):
    PLAY = "Play"
    CLICK = "Click"


class AdLogSource(str, Enum):
    VIDEO = "Video"
    ASIDE = "Aside"

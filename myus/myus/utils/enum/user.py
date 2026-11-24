from enum import Enum


class GenderType(str, Enum):
    MALE = "Male"
    FEMALE = "Female"
    SECRET = "Secret"


class PlanName(str, Enum):
    FREE = "Free"
    BASIC = "Basic"
    STANDARD = "Standard"
    PREMIUM = "Premium"
    ULTIMATE = "Ultimate"


class PlayerColor(str, Enum):
    DEFAULT = "Default"
    BLACK = "Black"
    BLUE = "Blue"
    PURPLE = "Purple"
    SKY = "Sky"


class BarColor(str, Enum):
    DEFAULT = "Default"
    CYAN = "Cyan"
    AURORA = "Aurora"

from enum import Enum


class GenderType(str, Enum):
    MALE = "Male"
    FEMALE = "Female"
    SECRET = "Secret"


class AgeGroup(str, Enum):
    UNDER18 = "Under18"
    AGE18 = "Age18"
    AGE25 = "Age25"
    AGE35 = "Age35"
    AGE45 = "Age45"
    OVER55 = "Over55"


class PlanName(str, Enum):
    FREE = "Free"
    BASIC = "Basic"
    STANDARD = "Standard"
    PREMIUM = "Premium"
    ULTIMATE = "Ultimate"


class BarColor(str, Enum):
    BLUE = "Blue"
    CYAN = "Cyan"
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
    ORANGE = "Orange"
    GREEN = "Green"
    YELLOW = "Yellow"
    WHITE = "White"
    AURORA = "Aurora"
    MIDNIGHT = "Midnight"


class AudioBarColor(str, Enum):
    AURORA = "Aurora"
    MIDNIGHT = "Midnight"
    BLUE = "Blue"
    CYAN = "Cyan"
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
    ORANGE = "Orange"
    GREEN = "Green"
    YELLOW = "Yellow"
    WHITE = "White"


class PlayerColor(str, Enum):
    DEFAULT = "Default"
    BLUE = "Blue"
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
    ORANGE = "Orange"
    GREEN = "Green"
    YELLOW = "Yellow"
    GOLD = "Gold"
    WHITE = "White"
    GRAY = "Gray"
    BLACK = "Black"


class FollowSort(str, Enum):
    LATEST = "Latest"
    OLDEST = "Oldest"
    FOLLOWER_COUNT = "FollowerCount"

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
    RED = "Red"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GREEN = "Green"
    BLUE = "Blue"
    PURPLE = "Purple"
    PINK = "Pink"
    GOLD = "Gold"
    WHITE = "White"
    GRAY = "Gray"
    BLACK = "Black"


class BarColor(str, Enum):
    DEFAULT = "Default"
    CYAN = "Cyan"
    AURORA = "Aurora"

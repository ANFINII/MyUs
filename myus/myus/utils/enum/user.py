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


class BarColor(str, Enum):
    AURORA = "Aurora"
    MIDNIGHT = "Midnight"
    DEFAULT = "Default"
    CYAN = "Cyan"
    RED = "Red"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GREEN = "Green"
    PURPLE = "Purple"
    PINK = "Pink"
    WHITE = "White"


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

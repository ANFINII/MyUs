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
    BLUE = "Blue"
    CYAN = "Cyan"
    PURPLE = "Purple"
    PINK = "Pink"
    RED = "Red"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GREEN = "Green"
    WHITE = "White"
    AURORA = "Aurora"
    MIDNIGHT = "Midnight"


class AudioBarColor(str, Enum):
    AURORA = "Aurora"
    MIDNIGHT = "Midnight"
    BLUE = "Blue"
    CYAN = "Cyan"
    PURPLE = "Purple"
    PINK = "Pink"
    RED = "Red"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GREEN = "Green"
    WHITE = "White"


class PlayerColor(str, Enum):
    DEFAULT = "Default"
    BLUE = "Blue"
    PURPLE = "Purple"
    PINK = "Pink"
    RED = "Red"
    ORANGE = "Orange"
    GOLD = "Gold"
    YELLOW = "Yellow"
    GREEN = "Green"
    WHITE = "White"
    GRAY = "Gray"
    BLACK = "Black"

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
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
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
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GREEN = "Green"
    WHITE = "White"


class PlayerColor(str, Enum):
    DEFAULT = "Default"
    BLUE = "Blue"
    RED = "Red"
    PURPLE = "Purple"
    PINK = "Pink"
    ORANGE = "Orange"
    YELLOW = "Yellow"
    GOLD = "Gold"
    GREEN = "Green"
    WHITE = "White"
    GRAY = "Gray"
    BLACK = "Black"

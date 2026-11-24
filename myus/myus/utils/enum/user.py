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
    CYAN = "Cyan"
    TEAL = "Teal"
    OCEAN = "Ocean"
    TURQUOISE = "Turquoise"
    DEEP_TEAL = "DeepTeal"
    TEAL_GRADIENT = "TealGradient"
    JADE = "Jade"
    BLACK = "Black"
    AURORA = "Aurora"
    AURORA_REVERSE = "AuroraReverse"
    BLUE = "Blue"
    PURPLE = "Purple"
    SKY = "Sky"
    COBALT = "Cobalt"


class BarColor(str, Enum):
    SKY = "Sky"
    CYAN = "Cyan"
    AURORA = "Aurora"

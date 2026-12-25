from enum import Enum


class ReactionEmoji(str, Enum):
    THUMBS_UP = "ThumbsUp"
    CLAP = "Clap"
    HANDS = "Hands"
    PRAY = "Pray"
    OK = "Ok"
    MUSCLE = "Muscle"
    HEART = "Heart"
    PARTY = "Party"
    FIRE = "Fire"
    SPARKLES = "Sparkles"
    HUNDRED = "Hundred"
    EYES = "Eyes"
    LAUGH = "Laugh"
    SURPRISE = "Surprise"
    HEART_EYES = "HeartEyes"
    PLEADING = "Pleading"
    CRY = "Cry"
    THINKING = "Thinking"


class ChatSound(str, Enum):
    OFF = "Off"
    ALL = "All"
    MENTION = "Mention"

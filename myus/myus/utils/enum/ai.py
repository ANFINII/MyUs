from enum import Enum


class AiProvider(str, Enum):
    GEMINI = "Gemini"
    OPENAI = "OpenAI"
    CLAUDE = "Claude"


class AiBlogEditKind(str, Enum):
    TYPO = "Typo"
    NOTATION = "Notation"
    CLARITY = "Clarity"
    STRUCTURE = "Structure"


class AiBlogFormatKind(str, Enum):
    HEADING = "Heading"
    LIST = "List"
    PARAGRAPH = "Paragraph"
    EMPHASIS = "Emphasis"
    LINE = "Line"

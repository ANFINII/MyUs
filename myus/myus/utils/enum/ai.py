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


class AiBlogWriteMode(str, Enum):
    APPEND = "Append"
    REPLACE = "Replace"


class AiBlogFormatKind(str, Enum):
    HEADING = "Heading"
    LIST = "List"
    PARAGRAPH = "Paragraph"
    EMPHASIS = "Emphasis"
    LINE = "Line"


class AiBlogDesignMood(str, Enum):
    CALM = "Calm"
    BOLD = "Bold"
    SOFT = "Soft"


class AiBlogDesignKind(str, Enum):
    LEFT_LINE = "LeftLine"
    HEADING_LINE = "HeadingLine"
    MARKER = "Marker"
    DIVIDER = "Divider"
    QUOTE = "Quote"
    TEXT_COLOR = "TextColor"

from enum import Enum


class AiProvider(str, Enum):
    GEMINI = "Gemini"
    OPENAI = "OpenAI"
    CLAUDE = "Claude"

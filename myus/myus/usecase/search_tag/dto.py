from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class SearchTagDTO:
    name: str
    sequence: int

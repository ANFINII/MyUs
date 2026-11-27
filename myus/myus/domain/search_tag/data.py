from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class SearchTagData:
    id: int
    author_id: int
    name: str
    sequence: int

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class OgpDTO:
    title: str
    name: str
    description: str
    image: str
    url: str
    type: str
    card: str
    schema: str
    author: str
    published_at: datetime | None
    body: str
    is_free: bool

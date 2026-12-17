from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class SitemapDTO:
    path: str
    updated_at: datetime | None

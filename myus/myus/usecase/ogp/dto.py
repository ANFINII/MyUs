from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class OgpDTO:
    title: str
    description: str
    image: str
    url: str
    type: str
    card: str

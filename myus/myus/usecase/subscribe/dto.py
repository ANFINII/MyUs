from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class SubscribeDTO:
    subscriber_count: int
    is_subscribe: bool

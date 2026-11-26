from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class SubscribeDTO:
    is_subscribe: bool
    subscriber_count: int

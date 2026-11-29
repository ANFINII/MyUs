from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class WatchLaterData:
    id: int
    user_id: int
    video_id: int

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class VideoLiveData:
    id: int
    video_id: int
    live_id: int

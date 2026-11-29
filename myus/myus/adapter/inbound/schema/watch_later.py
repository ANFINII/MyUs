from pydantic import BaseModel


class WatchLaterIn(BaseModel):
    video_ulid: str
    is_watch_later: bool


class WatchLaterOut(BaseModel):
    is_watch_later: bool

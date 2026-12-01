from pydantic import BaseModel
from myus.utils.enum.media import MediaType


class HashtagIn(BaseModel):
    ulid: str
    name: str


class HashtagOut(BaseModel):
    ulid: str
    name: str


HashtagsOut = list[HashtagOut]


class MediaHashtagsIn(BaseModel):
    media_type: MediaType
    media_ulid: str
    hashtags: list[HashtagIn]

from pydantic import BaseModel
from myus.utils.enum.media import MediaType


class LikeOut(BaseModel):
    like_count: int
    is_like: bool


class LikeMediaIn(BaseModel):
    ulid: str
    media_type: MediaType


class LikeCommentIn(BaseModel):
    ulid: str


class LikeQuipIn(BaseModel):
    ulid: str

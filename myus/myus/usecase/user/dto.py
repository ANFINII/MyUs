from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AuthorDTO:
    ulid: str
    avatar: str
    nickname: str
    follower_count: int


@dataclass(frozen=True, slots=True)
class MediaUserDTO:
    is_like: bool
    is_subscribe: bool
    is_member: bool


@dataclass(frozen=True, slots=True)
class LikeDTO:
    like_count: int
    is_like: bool

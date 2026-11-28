from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class FollowData:
    id: int
    follower_id: int
    followee_id: int
    is_follow: bool

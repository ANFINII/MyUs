from dataclasses import dataclass
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class RelationData:
    id: int
    parent_type: MediaType
    parent_id: int
    child_type: MediaType
    child_id: int

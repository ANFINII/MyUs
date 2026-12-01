from dataclasses import dataclass
from myus.utils.enum.es import ProjectorName


@dataclass(frozen=True, slots=True)
class ProjectionProgressData:
    id: int
    aggregate_type: str
    aggregate_id: str
    projector: ProjectorName
    last_applied_seq: int

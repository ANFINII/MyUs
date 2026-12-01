from dataclasses import dataclass
from myus.utils.enum.es import ProjectorName


@dataclass(frozen=True, slots=True)
class ProjectionProgressData:
    id: int
    aggregate_id: str
    projector: ProjectorName
    aggregate_type: str
    last_applied_seq: int

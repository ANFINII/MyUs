from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass(frozen=True, slots=True)
class EventEnvelopeData[E]:
    event_id: UUID
    aggregate_id: str
    aggregate_type: str
    seq: int
    event: E
    occurred_at: datetime

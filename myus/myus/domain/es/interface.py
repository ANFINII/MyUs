from abc import ABC, abstractmethod
from typing import Any
from myus.utils.common.result import AppendError, FatalError, HistoryError, Result
from .data import EventEnvelopeData


class EventStoreInterface(ABC):
    @abstractmethod
    def get_aggregate_ids(self, aggregate_type: str) -> Result[list[str], FatalError]:
        ...

    @abstractmethod
    def load(self, aggregate_type: str, aggregate_id: str, after_seq: int) -> Result[list[EventEnvelopeData[Any]], HistoryError]:
        ...

    @abstractmethod
    def append(self, envelopes: list[EventEnvelopeData[Any]]) -> Result[None, AppendError]:
        ...

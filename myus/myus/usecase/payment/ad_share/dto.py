from dataclasses import dataclass
from datetime import datetime
from ...user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class AdShareDTO:
    month: str
    amount: int
    transfer_amount: int
    transferred_at: datetime | None


@dataclass(frozen=True, slots=True)
class AdShareChannelDTO:
    subscriber_count: int
    view_count: int
    can_enable: bool
    is_stopped: bool
    started_at: datetime | None


@dataclass(frozen=True, slots=True)
class AdShareMonthlyDTO:
    month: str
    amount: int
    balance: int
    transfer_amount: int
    author: AuthorDTO


@dataclass(frozen=True, slots=True)
class AdShareTransferDTO:
    transferred_count: int
    waiting_count: int

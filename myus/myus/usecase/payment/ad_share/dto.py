from dataclasses import dataclass
from datetime import datetime
from myus.utils.enum.advertise import AdShareStatus
from ...user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class AdShareDTO:
    month: str
    amount: int
    transfer_amount: int
    is_estimated: bool
    transferred_at: datetime | None


@dataclass(frozen=True, slots=True)
class AdShareChannelDTO:
    subscriber_count: int
    view_count: int
    can_enable: bool
    status: AdShareStatus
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

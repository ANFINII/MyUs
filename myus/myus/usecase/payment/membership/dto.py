from dataclasses import dataclass
from datetime import datetime
from myus.domain.channel.data import ChannelData
from myus.domain.payment.data import MoneyData


@dataclass(frozen=True, slots=True)
class PaymentMembershipDTO:
    price: MoneyData | None
    description: str
    member_count: int
    banner: str
    is_closed: bool
    is_member: bool
    is_canceled: bool
    period_ends_at: datetime | None


@dataclass(frozen=True, slots=True)
class PaymentMembershipJoinDTO:
    channel: ChannelData
    price: MoneyData
    started_at: datetime
    period_ends_at: datetime
    is_canceled: bool


@dataclass(frozen=True, slots=True)
class PaymentMembershipMemberDTO:
    started_at: datetime
    months: int
    is_canceled: bool

from dataclasses import dataclass
from ...user.dto import AuthorDTO


@dataclass(frozen=True, slots=True)
class AdShareDTO:
    month: str
    amount: int
    balance: int
    transfer_amount: int
    author: AuthorDTO


@dataclass(frozen=True, slots=True)
class AdShareTransferDTO:
    transferred_count: int
    waiting_count: int

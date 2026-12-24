from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AdShareDTO:
    user_ulid: str
    nickname: str
    month: str
    amount: int
    balance: int
    transfer_amount: int


@dataclass(frozen=True, slots=True)
class AdShareTransferDTO:
    transferred_count: int
    waiting_count: int

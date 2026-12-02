from enum import Enum


class ProjectorName(str, Enum):
    SUBSCRIPTION = "Subscription"
    TRANSACTION = "Transaction"
    PAYOUT = "Payout"
    LEDGER = "Ledger"

from dataclasses import dataclass
from myus.domain.payment.data import MoneyData


@dataclass(frozen=True, slots=True)
class PaymentPlanDTO:
    name: str
    price: MoneyData

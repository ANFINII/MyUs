from dataclasses import dataclass
from myus.utils.enum.i18n import Currency


@dataclass(frozen=True, slots=True)
class MoneyData:
    amount: int
    currency: Currency

from dataclasses import dataclass
from myus.utils.enum.payment import PaymentProvider


@dataclass(frozen=True, slots=True)
class PriceExternalData:
    id: int
    price_id: int
    external_id: str
    provider: PaymentProvider

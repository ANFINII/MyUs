from dataclasses import dataclass
from myus.utils.enum.payment import PaymentProvider


@dataclass(frozen=True, slots=True)
class PaymentSellerData:
    id: int
    user_id: int
    external_id: str
    provider: PaymentProvider
    is_enabled: bool

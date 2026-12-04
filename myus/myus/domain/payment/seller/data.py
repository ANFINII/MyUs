from dataclasses import dataclass
from myus.utils.enum.i18n import Country
from myus.utils.enum.payment import PaymentProvider


SELLER_COUNTRIES = [Country.JP]


@dataclass(frozen=True, slots=True)
class PaymentSellerData:
    id: int
    user_id: int
    external_id: str
    provider: PaymentProvider
    is_enabled: bool

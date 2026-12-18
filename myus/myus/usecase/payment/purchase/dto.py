from dataclasses import dataclass
from datetime import datetime
from myus.domain.channel.data import ChannelData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.media import MediaType


@dataclass(frozen=True, slots=True)
class PaymentPurchaseDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    currency: Currency
    amount: int
    expires_at: datetime | None
    created_at: datetime
    channel: ChannelData


@dataclass(frozen=True, slots=True)
class PaymentSellerPurchaseDTO:
    media_type: MediaType
    ulid: str
    title: str
    thumbnail: str
    currency: Currency
    amount: int
    fee: int
    earning: int
    created_at: datetime
    channel: ChannelData

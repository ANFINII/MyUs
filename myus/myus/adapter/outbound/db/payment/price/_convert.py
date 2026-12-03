from myus.db.models.payment import Price
from myus.domain.payment.price.data import PriceData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PriceInterval, PriceType


def convert_data(obj: Price) -> PriceData:
    return PriceData(
        id=obj.id,
        ulid=obj.ulid,
        type=PriceType(obj.type),
        interval=PriceInterval(obj.interval) if obj.interval else None,
        currency=Currency(obj.currency),
        amount=obj.amount,
    )

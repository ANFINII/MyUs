from myus.db.models.product import PriceExternal
from myus.domain.payment.price_external.data import PriceExternalData
from myus.utils.enum.payment import PaymentProvider


def convert_data(obj: PriceExternal) -> PriceExternalData:
    return PriceExternalData(
        id=obj.id,
        price_id=obj.price_id,
        external_id=obj.external_id,
        provider=PaymentProvider(obj.provider),
    )


def marshal_data(data: PriceExternalData) -> PriceExternal:
    return PriceExternal(
        id=data.id if data.id != 0 else None,
        price_id=data.price_id,
        external_id=data.external_id,
        provider=data.provider,
    )

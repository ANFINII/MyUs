from myus.db.models.payment import PriceNotice
from myus.domain.payment.price_notice.data import PriceNoticeData


def convert_data(obj: PriceNotice) -> PriceNoticeData:
    return PriceNoticeData(
        id=obj.id,
        subscription_id=obj.subscription_id,
        price_id=obj.price_id,
        notified_at=obj.notified_at,
    )


def marshal_data(data: PriceNoticeData) -> PriceNotice:
    return PriceNotice(
        id=data.id if data.id != 0 else None,
        subscription_id=data.subscription_id,
        price_id=data.price_id,
    )

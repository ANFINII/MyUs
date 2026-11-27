from myus.db.models.payment import PaymentPayout
from myus.domain.payment.payout.data import PayoutData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import PaymentProvider, PayoutStatus


def convert_data(obj: PaymentPayout) -> PayoutData:
    return PayoutData(
        id=obj.id,
        provider=PaymentProvider(obj.provider),
        external_id=obj.external_id,
        status=PayoutStatus(obj.status),
        currency=Currency(obj.currency),
        amount=obj.amount,
        arrives_at=obj.arrives_at,
        last_event_at=obj.last_event_at,
    )


def marshal_data(data: PayoutData) -> PaymentPayout:
    return PaymentPayout(
        id=data.id if data.id != 0 else None,
        provider=data.provider,
        external_id=data.external_id,
        status=data.status,
        currency=data.currency,
        amount=data.amount,
        arrives_at=data.arrives_at,
        last_event_at=data.last_event_at,
    )

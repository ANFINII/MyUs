from myus.db.models.payment import Subscription
from myus.domain.payment.data import MoneyData
from myus.domain.payment.subscription.data import SubscriptionData
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import SubscriptionStatus


def convert_data(obj: Subscription) -> SubscriptionData:
    return SubscriptionData(
        id=obj.id,
        payment_customer_id=obj.payment_customer_id,
        seller_id=obj.seller_id,
        external_id=obj.external_id,
        product_code=obj.product_code,
        price_id=obj.price_id or 0,
        status=SubscriptionStatus(obj.status),
        price=MoneyData(amount=obj.price_amount, currency=Currency(obj.price_currency)),
        started_at=obj.started_at,
        period_ends_at=obj.period_ends_at,
        canceled_at=obj.canceled_at,
        last_event_at=obj.last_event_at,
    )


def marshal_data(data: SubscriptionData) -> Subscription:
    return Subscription(
        id=data.id if data.id != 0 else None,
        payment_customer_id=data.payment_customer_id,
        seller_id=data.seller_id,
        external_id=data.external_id,
        product_code=data.product_code,
        price_id=data.price_id if data.price_id != 0 else None,
        status=data.status,
        price_currency=data.price.currency,
        price_amount=data.price.amount,
        started_at=data.started_at,
        period_ends_at=data.period_ends_at,
        canceled_at=data.canceled_at,
        last_event_at=data.last_event_at,
    )

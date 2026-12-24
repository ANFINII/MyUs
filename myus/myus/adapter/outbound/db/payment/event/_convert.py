from typing import assert_never
from pydantic import TypeAdapter
from myus.db.models.payment import PaymentEvent
from myus.domain.payment.event.data import AdSharePaidContentData, AdvertisePaidContentData, PaymentEventContent, PaymentEventData, PaymentFailedContentData, PaymentPaidContentData, PayoutContentData, ProviderSubscriptionData, PurchasePaidContentData, RefundContentData
from myus.utils.enum.payment import PaymentProvider, WebhookEventType


def convert_data(obj: PaymentEvent) -> PaymentEventData:
    event_type = WebhookEventType(obj.event_type)
    return PaymentEventData(
        id=obj.id,
        event_type=event_type,
        event_id=obj.event_id,
        external_id=obj.external_id,
        provider=PaymentProvider(obj.provider),
        payload=obj.payload,
        last_error=obj.last_error,
        attempts=obj.attempts,
        occurred_at=obj.occurred_at,
        processed_at=obj.processed_at,
        content=convert_content(event_type, obj.content),
    )


def convert_content(event_type: WebhookEventType, content: str) -> PaymentEventContent:
    match event_type:
        case WebhookEventType.SUBSCRIPTION_CREATED | WebhookEventType.SUBSCRIPTION_UPDATED | WebhookEventType.SUBSCRIPTION_CANCELED:
            return TypeAdapter(ProviderSubscriptionData).validate_json(content)
        case WebhookEventType.PAYMENT_SUCCEEDED:
            return TypeAdapter(PaymentPaidContentData).validate_json(content)
        case WebhookEventType.PAYMENT_FAILED:
            return TypeAdapter(PaymentFailedContentData).validate_json(content)
        case WebhookEventType.REFUND_ISSUED:
            return TypeAdapter(RefundContentData).validate_json(content)
        case WebhookEventType.PAYOUT_PAID:
            return TypeAdapter(PayoutContentData).validate_json(content)
        case WebhookEventType.PURCHASE_SUCCEEDED:
            return TypeAdapter(PurchasePaidContentData | AdvertisePaidContentData).validate_json(content)
        case WebhookEventType.AD_SHARE_PAID:
            return TypeAdapter(AdSharePaidContentData).validate_json(content)
        case _:
            assert_never(event_type)


def marshal_data(data: PaymentEventData) -> PaymentEvent:
    return PaymentEvent(
        id=data.id if data.id != 0 else None,
        event_type=data.event_type,
        event_id=data.event_id,
        external_id=data.external_id,
        provider=data.provider,
        payload=data.payload,
        content=marshal_content(data.content),
        last_error=data.last_error,
        attempts=data.attempts,
        occurred_at=data.occurred_at,
        processed_at=data.processed_at,
    )


def marshal_content(content: PaymentEventContent) -> str:
    return TypeAdapter(PaymentEventContent).dump_json(content).decode()

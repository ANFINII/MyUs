import stripe
from datetime import datetime, timezone
from typing import Literal, assert_never
from stripe.params.checkout import (
    SessionCreateParams,
    SessionCreateParamsLineItem,
    SessionCreateParamsLineItemPriceData,
    SessionCreateParamsLineItemPriceDataProductData,
    SessionCreateParamsPaymentIntentData,
    SessionCreateParamsPaymentIntentDataTransferData,
    SessionCreateParamsSubscriptionData,
    SessionCreateParamsSubscriptionDataTransferData,
)
from myus.domain.payment.data import MoneyData
from myus.domain.payment.event.data import AdvertisePaidContentData, BalanceData, PaymentEventContent, PaymentEventData, PaymentFailedContentData, PaymentPaidContentData, PayoutContentData, ProviderSubscriptionData, PurchasePaidContentData
from myus.domain.payment.provider.data import CheckoutData, CheckoutFailedData
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import CheckoutError, PaymentProvider, PaymentType, PriceInterval, PayoutStatus, SubscriptionStatus, WebhookEventType


def convert_stripe_event(event: stripe.Event, event_type: WebhookEventType, payload: bytes, external_id: str, content: PaymentEventContent) -> PaymentEventData:
    return PaymentEventData(
        id=0,
        event_type=event_type,
        event_id=event.id,
        external_id=external_id,
        provider=PaymentProvider.STRIPE,
        payload=payload.decode(),
        last_error="",
        attempts=0,
        occurred_at=stripe_datetime(event.created),
        processed_at=datetime.min.replace(tzinfo=timezone.utc),
        content=content,
    )


def stripe_locale(locale: Locale) -> str:
    match locale:
        case Locale.JA:
            return "ja"
        case Locale.EN:
            return "en"
        case Locale.ZH:
            return "zh"
        case Locale.KO:
            return "ko"
        case _:
            assert_never(locale)


def stripe_mode(payment_type: PaymentType) -> str:
    match payment_type:
        case PaymentType.SUBSCRIPTION:
            return "subscription"
        case PaymentType.ONE_TIME:
            return "payment"
        case _:
            assert_never(payment_type)


def transfer_amount(price: MoneyData, fee_rate: int) -> int:
    return price.amount * (100 - fee_rate) // 100


def transfer_percent(price: MoneyData, fee_rate: int) -> float:
    return round(transfer_amount(price, fee_rate) * 100 / price.amount, 2)


def stripe_product_id(product_ulid: str) -> str:
    return f"prod_{product_ulid}"


def stripe_interval(interval: PriceInterval) -> Literal["month", "year"]:
    match interval:
        case PriceInterval.MONTH:
            return "month"
        case PriceInterval.YEAR:
            return "year"
        case _:
            assert_never(interval)


def convert_line_items(input: CheckoutData) -> list[SessionCreateParamsLineItem] | CheckoutFailedData:
    match input.payment_type:
        case PaymentType.SUBSCRIPTION:
            if len(input.price_external_id) == 0:
                return CheckoutFailedData(error=CheckoutError.UNKNOWN_PRODUCT, message=f"price not created for product_code={input.product_code}")
            return [SessionCreateParamsLineItem(price=input.price_external_id, quantity=1)]
        case PaymentType.ONE_TIME:
            if input.price.amount <= 0:
                return CheckoutFailedData(error=CheckoutError.INVALID_AMOUNT, message=f"invalid amount={input.price.amount}")
            price_data = SessionCreateParamsLineItemPriceData(
                currency=input.price.currency.value.lower(),
                unit_amount=input.price.amount,
                product_data=SessionCreateParamsLineItemPriceDataProductData(name=input.description),
            )
            return [SessionCreateParamsLineItem(price_data=price_data, quantity=1)]
        case _:
            assert_never(input.payment_type)


def convert_payment_params(input: CheckoutData) -> SessionCreateParams:
    metadata = {"user_ulid": input.customer.user_ulid, "product_code": input.product_code, "price_ulid": input.price_ulid}
    is_marketplace = len(input.marketplace.seller_id) > 0

    match input.payment_type:
        case PaymentType.SUBSCRIPTION:
            sub_data = SessionCreateParamsSubscriptionData(metadata=metadata)
            if is_marketplace:
                sub_data["transfer_data"] = SessionCreateParamsSubscriptionDataTransferData(destination=input.marketplace.seller_id, amount_percent=transfer_percent(input.price, input.marketplace.fee_rate))
            return SessionCreateParams(subscription_data=sub_data)
        case PaymentType.ONE_TIME:
            pi_data = SessionCreateParamsPaymentIntentData(capture_method="automatic", metadata=metadata)
            if is_marketplace:
                amount = transfer_amount(input.price, input.marketplace.fee_rate)
                pi_data["transfer_data"] = SessionCreateParamsPaymentIntentDataTransferData(destination=input.marketplace.seller_id, amount=amount)
            return SessionCreateParams(payment_intent_data=pi_data, customer_creation="always")
        case _:
            assert_never(input.payment_type)


def convert_stripe_params(input: CheckoutData) -> SessionCreateParams | CheckoutFailedData:
    line_items = convert_line_items(input)
    if isinstance(line_items, CheckoutFailedData):
        return line_items

    return SessionCreateParams(
        mode=stripe_mode(input.payment_type),
        line_items=line_items,
        currency=input.price.currency.value.lower(),
        success_url=input.redirect.success_url,
        cancel_url=input.redirect.cancel_url,
        client_reference_id=input.customer.user_ulid,
        customer_email=input.customer.email,
        metadata={"group": input.group},
        locale=stripe_locale(input.locale),
        **convert_payment_params(input),
    )


def is_same_checkout(session: stripe.checkout.Session, input: CheckoutData) -> bool:
    metadata = session.metadata
    group = metadata["group"] if metadata is not None and "group" in metadata else ""
    return session.client_reference_id == input.customer.user_ulid and group == input.group


def stripe_subscription_status(status: str) -> SubscriptionStatus:
    match status:
        case "active" | "trialing":
            return SubscriptionStatus.ACTIVE
        case "past_due" | "unpaid":
            return SubscriptionStatus.PAST_DUE
        case "canceled":
            return SubscriptionStatus.CANCELED
        case "incomplete":
            return SubscriptionStatus.INCOMPLETE
        case _:
            return SubscriptionStatus.EXPIRED


def stripe_datetime(timestamp: int | None) -> datetime:
    if timestamp is None:
        return datetime.min.replace(tzinfo=timezone.utc)
    return datetime.fromtimestamp(timestamp, tz=timezone.utc)


def stripe_period_end(subscription: stripe.Subscription) -> datetime:
    items = subscription["items"].data
    if len(items) == 0:
        return stripe_datetime(None)
    return stripe_datetime(items[0].current_period_end)


def stripe_price(subscription: stripe.Subscription) -> MoneyData:
    items = subscription["items"].data
    if len(items) == 0:
        return MoneyData(amount=0, currency=Currency.JPY)
    price = items[0].price
    return MoneyData(amount=price.unit_amount or 0, currency=stripe_currency(price.currency))


def stripe_price_external_id(subscription: stripe.Subscription) -> str:
    items = subscription["items"].data
    if len(items) == 0:
        return ""
    return str(items[0].price.id)


def stripe_metadata(subscription: stripe.Subscription, key: str) -> str:
    metadata = subscription.metadata
    return metadata[key] if key in metadata else ""


def convert_stripe_subscription(subscription: stripe.Subscription) -> ProviderSubscriptionData:
    return ProviderSubscriptionData(
        external_id=subscription.id,
        customer_id=stripe_id(subscription.customer),
        user_ulid=stripe_metadata(subscription, "user_ulid"),
        provider=PaymentProvider.STRIPE,
        product_code=stripe_metadata(subscription, "product_code"),
        status=stripe_subscription_status(subscription.status),
        price=stripe_price(subscription),
        started_at=stripe_datetime(subscription.start_date),
        period_ends_at=stripe_period_end(subscription),
        canceled_at=stripe_datetime(subscription.canceled_at),
        price_external_id=stripe_price_external_id(subscription),
    )


def stripe_id(field: str | stripe.StripeObject | None) -> str:
    if field is None:
        return ""
    if isinstance(field, str):
        return field
    return str(field["id"])


def stripe_currency(currency: str) -> Currency:
    return Currency(currency.upper())


def stripe_payout_status(status: str) -> PayoutStatus:
    match status:
        case "paid":
            return PayoutStatus.PAID
        case "in_transit":
            return PayoutStatus.IN_TRANSIT
        case "failed":
            return PayoutStatus.FAILED
        case "canceled":
            return PayoutStatus.CANCELED
        case _:
            return PayoutStatus.PENDING


def convert_stripe_balance(balance: stripe.BalanceTransaction) -> BalanceData:
    return BalanceData(
        external_id=balance.id,
        amount=balance.amount,
        fee=balance.fee,
        currency=stripe_currency(balance.currency),
        occurred_at=stripe_datetime(balance.created),
    )


def convert_stripe_paid(invoice: stripe.Invoice, balance: stripe.BalanceTransaction, transfer_balances: list[stripe.BalanceTransaction]) -> PaymentPaidContentData:
    details = invoice.parent.subscription_details if invoice.parent is not None else None
    metadata = details.metadata if details is not None else None
    return PaymentPaidContentData(
        customer_id=stripe_id(invoice.customer),
        user_ulid=str(metadata["user_ulid"]) if metadata is not None and "user_ulid" in metadata else "",
        subscription_external_id=stripe_id(details.subscription) if details is not None else "",
        receipt_number=invoice.number or "",
        balance=convert_stripe_balance(balance),
        transfer_balances=[convert_stripe_balance(b) for b in transfer_balances],
    )


def convert_stripe_failed(invoice: stripe.Invoice) -> PaymentFailedContentData:
    parent = getattr(invoice, "parent", None)
    details = parent.subscription_details if parent is not None else None
    metadata = details.metadata if details is not None else None
    return PaymentFailedContentData(
        user_ulid=str(metadata["user_ulid"]) if metadata is not None and "user_ulid" in metadata else "",
        subscription_external_id=stripe_id(details.subscription) if details is not None else "",
        attempt_count=getattr(invoice, "attempt_count", 0),
    )


def convert_stripe_purchase(session: stripe.checkout.Session, payment_intent: stripe.PaymentIntent, charge: stripe.Charge, balance: stripe.BalanceTransaction, transfer_balance: stripe.BalanceTransaction) -> PurchasePaidContentData:
    metadata = payment_intent.metadata
    return PurchasePaidContentData(
        customer_id=stripe_id(session.customer),
        user_ulid=session.client_reference_id or "",
        product_code=str(metadata["product_code"]) if "product_code" in metadata else "",
        price_ulid=str(metadata["price_ulid"]) if "price_ulid" in metadata else "",
        receipt_number=charge.receipt_number or "",
        balance=convert_stripe_balance(balance),
        transfer_balance=convert_stripe_balance(transfer_balance),
    )


def convert_stripe_ad(session: stripe.checkout.Session, payment_intent: stripe.PaymentIntent, charge: stripe.Charge, balance: stripe.BalanceTransaction) -> AdvertisePaidContentData:
    metadata = payment_intent.metadata
    return AdvertisePaidContentData(
        customer_id=stripe_id(session.customer),
        user_ulid=session.client_reference_id or "",
        advertise_ulid=str(metadata["product_code"]) if "product_code" in metadata else "",
        receipt_number=charge.receipt_number or "",
        balance=convert_stripe_balance(balance),
    )

def convert_stripe_payout(payout: stripe.Payout, balance_external_ids: list[str]) -> PayoutContentData:
    return PayoutContentData(
        amount=payout.amount,
        currency=stripe_currency(payout.currency),
        status=stripe_payout_status(payout.status),
        arrives_at=stripe_datetime(payout.arrival_date),
        balance_external_ids=balance_external_ids,
    )

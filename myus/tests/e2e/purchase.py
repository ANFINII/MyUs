import sys
from datetime import timedelta
from django.utils import timezone
from myus.adapter.outbound.payment.stripe._convert import transfer_amount
from myus.db.models.payment import PaymentLedgerEntry, Purchase
from myus.db.models.product import ProductItem
from myus.db.models.user import User
from myus.domain.payment.data import MoneyData
from myus.domain.payment.event.data import BalanceData, PaymentEventContent, PaymentEventData, PurchasePaidContentData, RefundContentData
from myus.usecase.payment.common import PLATFORM_FEE_RATE
from myus.usecase.payment.event.convert import apply_payment_event
from myus.usecase.payment.event.core import receive_payment_event
from myus.utils.enum.i18n import Currency
from myus.utils.enum.payment import LedgerEntryType, PaymentProvider, WebhookEventType
from myus.utils.functions.transaction import atomic_result
from tests.e2e.plan import check_database


def send_event(event_type: WebhookEventType, event_id: str, external_id: str, content: PaymentEventContent) -> None:
    now = timezone.now()
    event = PaymentEventData(id=0, event_type=event_type, event_id=event_id, external_id=external_id, provider=PaymentProvider.STRIPE, payload="{}", last_error="", attempts=0, occurred_at=now, processed_at=now, content=content)
    receive_ret = receive_payment_event(event)
    if receive_ret.is_err:
        sys.exit(receive_ret.err_value.message)

    apply_ret = atomic_result(lambda: apply_payment_event(event))
    if apply_ret.is_err:
        sys.exit(apply_ret.err_value.message)


def build_balance(external_id: str, amount: int) -> BalanceData:
    return BalanceData(external_id=external_id, amount=amount, fee=0, currency=Currency.JPY, occurred_at=timezone.now())


def pay(username: str, kind: str, media_ulid: str) -> None:
    check_database()
    user = User.objects.get(username=username)
    item = ProductItem.objects.select_related("product").get(**{f"{kind}__ulid": media_ulid})
    price = item.product.prices.get(is_active=True)
    key = f"{username}_{media_ulid}"
    earning = transfer_amount(MoneyData(amount=price.amount, currency=Currency.JPY), PLATFORM_FEE_RATE)
    content = PurchasePaidContentData(
        customer_id=f"cus_{username}",
        user_ulid=user.ulid,
        product_code=item.product.ulid,
        receipt_number="",
        balance=build_balance(f"txn_{key}", price.amount),
        transfer_balance=build_balance(f"tr_{key}", -earning),
        price_ulid=price.ulid,
    )
    send_event(WebhookEventType.PURCHASE_SUCCEEDED, f"evt_{key}", f"pi_{key}", content)


def refund(username: str, media_ulid: str) -> None:
    check_database()
    key = f"{username}_{media_ulid}"
    sale = PaymentLedgerEntry.objects.get(external_id=f"txn_{key}", entry_type=LedgerEntryType.SALE)
    transfer = PaymentLedgerEntry.objects.get(external_id=f"tr_{key}", entry_type=LedgerEntryType.TRANSFER)
    content = RefundContentData(balances=[build_balance(f"re_{key}", -sale.amount)], transfer_balances=[build_balance(f"trr_{key}", -transfer.amount)])
    send_event(WebhookEventType.REFUND_ISSUED, f"evt_refund_{key}", f"pi_{key}", content)


def clear_purchases() -> None:
    check_database()
    Purchase.objects.all().delete()


def expire(username: str, kind: str, media_ulid: str) -> None:
    check_database()
    item = ProductItem.objects.get(**{f"{kind}__ulid": media_ulid})
    Purchase.objects.filter(user__username=username, product=item.product).update(expires_at=timezone.now() - timedelta(minutes=1))

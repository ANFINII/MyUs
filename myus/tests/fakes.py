from dataclasses import replace
from datetime import datetime, timezone
from myus.domain.payment.data import MoneyData
from myus.domain.payment.event.data import BalanceData, ProviderSubscriptionData
from myus.domain.payment.provider.data import PriceCreateData, PriceCreatedData, PriceCreateResult, CancelResult, CancelSuccessData, CheckoutData, CheckoutResult, PaymentMethodSessionResult, PlanChangeResult, PlanChangeSuccessData, RevokeResult, SellerOnboardCreatedData, SellerOnboardData, SellerOnboardResult, SellerStatusResult, TransferData, TransferFailedData, TransferResult, TransferSuccessData, WebhookVerifyResult
from myus.domain.payment.provider.interface import PaymentInterface
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import PaymentProvider, SubscriptionStatus, TransferError


class FakePayment(PaymentInterface):
    def __init__(self) -> None:
        self.subscriptions: dict[str, ProviderSubscriptionData] = {}
        self.canceled_ids: list[str] = []
        self.idempotency_keys: list[str] = []
        self.transfers: dict[str, TransferData] = {}
        self.is_transfer_failed = False
        self.cancel_result: CancelResult = CancelSuccessData(
            canceled_at=datetime(2026, 10, 15, tzinfo=timezone.utc),
            period_ends_at=datetime(2026, 11, 1, tzinfo=timezone.utc),
        )

    def create_price(self, input: PriceCreateData) -> Result[PriceCreateResult, FatalError]:
        return Result.ok(PriceCreatedData(external_id=f"price_{input.price_ulid}"))

    def create_checkout(self, input: CheckoutData) -> Result[CheckoutResult, FatalError]:
        raise NotImplementedError

    def verify_webhook(self, payload: bytes, signature: str) -> Result[WebhookVerifyResult, FatalError]:
        raise NotImplementedError

    def cancel_subscription(self, external_id: str, idempotency_key: str) -> Result[CancelResult, FatalError]:
        self.canceled_ids.append(external_id)
        self.idempotency_keys.append(idempotency_key)
        if isinstance(self.cancel_result, CancelSuccessData) and external_id in self.subscriptions:
            self.subscriptions[external_id] = replace(self.subscriptions[external_id], canceled_at=self.cancel_result.canceled_at, period_ends_at=self.cancel_result.period_ends_at)
        return Result.ok(self.cancel_result)

    def revoke_cancellation(self, external_id: str) -> Result[RevokeResult, FatalError]:
        raise NotImplementedError

    def change_plan(self, external_id: str, product_code: str, price_external_id: str) -> Result[PlanChangeResult, FatalError]:
        raise NotImplementedError

    def change_price(self, external_id: str, price_external_id: str, price: MoneyData, fee_rate: int, idempotency_key: str) -> Result[PlanChangeResult, FatalError]:
        subscription = replace(self.subscriptions[external_id], price_external_id=price_external_id)
        self.subscriptions[external_id] = subscription
        self.idempotency_keys.append(idempotency_key)
        return Result.ok(PlanChangeSuccessData(subscription=subscription))

    def get_subscription(self, external_id: str) -> Result[ProviderSubscriptionData, FatalError]:
        return Result.ok(self.subscriptions[external_id])

    def create_payment_method_session(self, customer_id: str, return_url: str, locale: Locale) -> Result[PaymentMethodSessionResult, FatalError]:
        raise NotImplementedError

    def onboard_seller(self, input: SellerOnboardData) -> Result[SellerOnboardResult, FatalError]:
        return Result.ok(SellerOnboardCreatedData(external_id=f"acct_{input.user_ulid}", redirect_url="https://example.com"))

    def get_seller(self, external_id: str) -> Result[SellerStatusResult, FatalError]:
        raise NotImplementedError

    def create_transfer(self, input: TransferData) -> Result[TransferResult, FatalError]:
        if self.is_transfer_failed:
            return Result.ok(TransferFailedData(error=TransferError.PROVIDER_REJECTED, message="balance_insufficient"))

        transfer = self.transfers.setdefault(input.group, input)
        balance = BalanceData(external_id=f"txn_{input.group}", amount=-transfer.amount, fee=0, currency=transfer.currency, occurred_at=datetime(2027, 1, 5, tzinfo=timezone.utc))
        return Result.ok(TransferSuccessData(external_id=f"tr_{input.group}", balance=balance))


def provider_subscription(external_id: str, user_ulid: str, product_code: str, status: SubscriptionStatus) -> ProviderSubscriptionData:
    return ProviderSubscriptionData(
        external_id=external_id,
        customer_id="cus_test",
        user_ulid=user_ulid,
        provider=PaymentProvider.STRIPE,
        product_code=product_code,
        status=status,
        price=MoneyData(amount=1200, currency=Currency.JPY),
        started_at=datetime(2026, 10, 1, tzinfo=timezone.utc),
        period_ends_at=datetime(2026, 11, 1, tzinfo=timezone.utc),
        canceled_at=datetime.min.replace(tzinfo=timezone.utc),
    )

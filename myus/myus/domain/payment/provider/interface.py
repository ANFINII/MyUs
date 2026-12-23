from abc import ABC, abstractmethod
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.i18n import Locale
from .data import CancelResult, CheckoutData, CheckoutResult, PriceCreateData, PriceCreateResult, PaymentMethodSessionResult, PlanChangeResult, RefundResult, RevokeResult, SellerOnboardData, SellerOnboardResult, SellerStatusResult, WebhookVerifyResult
from ..data import MoneyData
from ..event.data import ProviderSubscriptionData


class PaymentInterface(ABC):
    @abstractmethod
    def create_price(self, input: PriceCreateData) -> Result[PriceCreateResult, FatalError]:
        ...

    @abstractmethod
    def create_checkout(self, input: CheckoutData) -> Result[CheckoutResult, FatalError]:
        ...

    @abstractmethod
    def verify_webhook(self, payload: bytes, signature: str) -> Result[WebhookVerifyResult, FatalError]:
        ...

    @abstractmethod
    def cancel_subscription(self, external_id: str, idempotency_key: str) -> Result[CancelResult, FatalError]:
        ...

    @abstractmethod
    def revoke_cancellation(self, external_id: str) -> Result[RevokeResult, FatalError]:
        ...

    @abstractmethod
    def refund_payment(self, external_id: str, amount: int, idempotency_key: str) -> Result[RefundResult, FatalError]:
        ...

    @abstractmethod
    def change_plan(self, external_id: str, product_code: str, price_external_id: str) -> Result[PlanChangeResult, FatalError]:
        ...

    @abstractmethod
    def change_price(self, external_id: str, price_external_id: str, price: MoneyData, fee_rate: int, idempotency_key: str) -> Result[PlanChangeResult, FatalError]:
        ...

    @abstractmethod
    def get_subscription(self, external_id: str) -> Result[ProviderSubscriptionData, FatalError]:
        ...

    @abstractmethod
    def create_payment_method_session(self, customer_id: str, return_url: str, locale: Locale) -> Result[PaymentMethodSessionResult, FatalError]:
        ...

    @abstractmethod
    def onboard_seller(self, input: SellerOnboardData) -> Result[SellerOnboardResult, FatalError]:
        ...

    @abstractmethod
    def get_seller(self, external_id: str) -> Result[SellerStatusResult, FatalError]:
        ...

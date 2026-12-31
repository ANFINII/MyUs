import stripe
from datetime import datetime, timezone
from typing import Any, assert_never
from stripe.params import SubscriptionModifyParams, SubscriptionModifyParamsTransferData
from django.conf import settings
from myus.domain.payment.data import MoneyData
from myus.domain.payment.event.data import PaymentEventContent, ProviderSubscriptionData, RefundContentData
from myus.domain.payment.provider.data import PriceCreateData, PriceCreatedData, PriceCreateFailedData, PriceCreateResult, CancelFailedData, CancelResult, CancelSuccessData, CheckoutCreatedData, CheckoutData, CheckoutFailedData, CheckoutResult, CheckoutSessionData, PaymentMethodSessionCreatedData, PaymentMethodSessionFailedData, PaymentMethodSessionResult, PlanChangeFailedData, PlanChangeResult, PlanChangeSuccessData, RevokeFailedData, RevokeResult, RevokeSuccessData, SellerOnboardCreatedData, SellerOnboardData, SellerOnboardFailedData, SellerOnboardResult, SellerStatusFailedData, SellerStatusResult, SellerStatusSuccessData, TransferData, TransferFailedData, TransferResult, TransferSuccessData, WebhookVerifiedData, WebhookVerifyFailedData, WebhookVerifyResult
from myus.domain.payment.provider.interface import PaymentInterface
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.i18n import Locale
from myus.utils.enum.payment import PriceCreateError, CancelError, CheckoutError, PaymentMethodSessionError, PaymentProvider, PlanChangeError, RevokeError, SellerOnboardError, SellerStatusError, TransferError, WebhookEventType, WebhookVerifyError
from ._convert import is_same_checkout, stripe_interval, stripe_product_id, convert_stripe_ad, convert_stripe_balance, convert_stripe_event, convert_stripe_failed, convert_stripe_paid, convert_stripe_params, convert_stripe_payout, convert_stripe_purchase, convert_stripe_subscription, stripe_id, stripe_locale, stripe_period_end, transfer_percent
from ._type import stripe_event_type


class StripeProvider(PaymentInterface):
    @Result.shield_exception()
    def create_price(self, input: PriceCreateData) -> Result[PriceCreateResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        product_id = stripe_product_id(input.product_ulid)
        try:
            try:
                stripe.Product.retrieve(product_id)
            except stripe.InvalidRequestError:
                stripe.Product.create(id=product_id, name=input.name, idempotency_key=f"product_{input.product_ulid}")
            price = stripe.Price.create(
                product=product_id,
                currency=input.currency.value.lower(),
                unit_amount=input.amount,
                recurring={"interval": stripe_interval(input.interval)},
                metadata={"price_ulid": input.price_ulid},
                idempotency_key=f"price_{input.price_ulid}",
            )
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(PriceCreateFailedData(error=PriceCreateError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(PriceCreateFailedData(error=PriceCreateError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(PriceCreatedData(external_id=price.id))

    @Result.shield_exception()
    def create_checkout(self, input: CheckoutData) -> Result[CheckoutResult, FatalError]:
        params = convert_stripe_params(input)
        if isinstance(params, CheckoutFailedData):
            return Result.ok(params)

        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            session = stripe.checkout.Session.create(**params)
            open_sessions = stripe.checkout.Session.list(customer_details={"email": input.customer.email}, status="open", limit=100)
            for open_session in list(open_sessions.auto_paging_iter()):
                if open_session.id != session.id and is_same_checkout(open_session, input):
                    stripe.checkout.Session.expire(open_session.id)
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(CheckoutFailedData(error=CheckoutError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(CheckoutFailedData(error=CheckoutError.PROVIDER_REJECTED, message=str(e)))

        if session.url is None or session.id is None:
            log.error("session missing url or id")
            return Result.ok(CheckoutFailedData(error=CheckoutError.PROVIDER_REJECTED, message="missing url or id in session"))

        return Result.ok(CheckoutCreatedData(session=CheckoutSessionData(
            external_id=session.id,
            provider=PaymentProvider.STRIPE,
            redirect_url=session.url,
        )))

    @Result.shield_exception()
    def verify_webhook(self, payload: bytes, signature: str) -> Result[WebhookVerifyResult, FatalError]:
        try:
            event = stripe.Webhook.construct_event(payload, signature, settings.STRIPE_WEBHOOK_SECRET)
        except stripe.SignatureVerificationError as e:
            log.warning("signature invalid", exc=e)
            return Result.ok(WebhookVerifyFailedData(error=WebhookVerifyError.INVALID_SIGNATURE, message=str(e)))
        except ValueError as e:
            log.warning("payload malformed", exc=e)
            return Result.ok(WebhookVerifyFailedData(error=WebhookVerifyError.MALFORMED_PAYLOAD, message=str(e)))

        event_type = stripe_event_type(event.type)
        if event_type is None:
            return Result.ok(WebhookVerifyFailedData(error=WebhookVerifyError.UNSUPPORTED_EVENT, message=f"unsupported event_type={event.type}"))

        stripe.api_key = settings.STRIPE_SECRET_KEY
        event_content = stripe_event_content(event_type, event.data.object.to_dict())
        if event_content is None:
            return Result.ok(WebhookVerifyFailedData(error=WebhookVerifyError.UNSUPPORTED_EVENT, message=f"no payment event_type={event.type} event_id={event.id}"))

        external_id, content = event_content
        return Result.ok(WebhookVerifiedData(event=convert_stripe_event(event, event_type, payload, external_id, content)))

    @Result.shield_exception()
    def cancel_subscription(self, external_id: str, idempotency_key: str) -> Result[CancelResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            subscription = stripe.Subscription.modify(external_id, cancel_at_period_end=True, idempotency_key=idempotency_key)
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(CancelFailedData(error=CancelError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(CancelFailedData(error=CancelError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(CancelFailedData(error=CancelError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(CancelSuccessData(
            canceled_at=datetime.now(timezone.utc),
            period_ends_at=stripe_period_end(subscription),
        ))

    @Result.shield_exception()
    def revoke_cancellation(self, external_id: str) -> Result[RevokeResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            subscription = stripe.Subscription.modify(external_id, cancel_at_period_end=False)
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(RevokeFailedData(error=RevokeError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(RevokeFailedData(error=RevokeError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(RevokeFailedData(error=RevokeError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(RevokeSuccessData(subscription=convert_stripe_subscription(subscription)))

    @Result.shield_exception()
    def change_plan(self, external_id: str, product_code: str, price_external_id: str) -> Result[PlanChangeResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            current = stripe.Subscription.retrieve(external_id)
            item_id = current["items"]["data"][0]["id"]
            subscription = stripe.Subscription.modify(
                external_id,
                items=[{"id": item_id, "price": price_external_id}],
                metadata={"product_code": product_code},
                proration_behavior="create_prorations",
            )
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(PlanChangeSuccessData(subscription=convert_stripe_subscription(subscription)))

    @Result.shield_exception()
    def change_price(self, external_id: str, price_external_id: str, price: MoneyData, fee_rate: int, idempotency_key: str) -> Result[PlanChangeResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            current = stripe.Subscription.retrieve(external_id)
            item_id = current["items"]["data"][0]["id"]
            params = SubscriptionModifyParams(items=[{"id": item_id, "price": price_external_id}], proration_behavior="none", idempotency_key=idempotency_key)
            if current.transfer_data is not None:
                params["transfer_data"] = SubscriptionModifyParamsTransferData(destination=stripe_id(current.transfer_data.destination), amount_percent=transfer_percent(price, fee_rate))
            subscription = stripe.Subscription.modify(external_id, **params)
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(PlanChangeFailedData(error=PlanChangeError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(PlanChangeSuccessData(subscription=convert_stripe_subscription(subscription)))

    @Result.shield_exception()
    def get_subscription(self, external_id: str) -> Result[ProviderSubscriptionData, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        subscription = stripe.Subscription.retrieve(external_id)
        return Result.ok(convert_stripe_subscription(subscription))

    @Result.shield_exception()
    def create_payment_method_session(self, external_id: str, return_url: str, locale: Locale) -> Result[PaymentMethodSessionResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            subscription = stripe.Subscription.retrieve(external_id)
            customer_id = stripe_id(subscription.customer)
            payment_method_id = stripe_id(subscription.default_payment_method)
            if len(payment_method_id) > 0:
                stripe.Customer.modify(customer_id, invoice_settings={"default_payment_method": payment_method_id})
                stripe.Subscription.modify(external_id, default_payment_method="")

            session = stripe.billing_portal.Session.create(
                customer=customer_id,
                return_url=return_url,
                locale=stripe_locale(locale),
                flow_data={"type": "payment_method_update", "after_completion": {"type": "redirect", "redirect": {"return_url": return_url}}},
            )
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(PaymentMethodSessionFailedData(error=PaymentMethodSessionError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(PaymentMethodSessionFailedData(error=PaymentMethodSessionError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(PaymentMethodSessionFailedData(error=PaymentMethodSessionError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(PaymentMethodSessionCreatedData(redirect_url=session.url))

    @Result.shield_exception()
    def onboard_seller(self, input: SellerOnboardData) -> Result[SellerOnboardResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        external_id = input.external_id
        try:
            if len(external_id) == 0:
                account = stripe.Account.create(
                    type="express",
                    country=input.country.value,
                    email=input.email,
                    metadata={"user_ulid": input.user_ulid},
                    idempotency_key=f"seller:{input.user_ulid}",
                )
                external_id = account.id
            link = stripe.AccountLink.create(account=external_id, type="account_onboarding", return_url=input.return_url, refresh_url=input.refresh_url)
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(SellerOnboardFailedData(error=SellerOnboardError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(SellerOnboardFailedData(error=SellerOnboardError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(SellerOnboardFailedData(error=SellerOnboardError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(SellerOnboardCreatedData(external_id=external_id, redirect_url=link.url))

    @Result.shield_exception()
    def get_seller(self, external_id: str) -> Result[SellerStatusResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            account = stripe.Account.retrieve(external_id)
        except stripe.InvalidRequestError as e:
            log.warning("not found", external_id=external_id, exc=e)
            return Result.ok(SellerStatusFailedData(error=SellerStatusError.NOT_FOUND, message=str(e)))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(SellerStatusFailedData(error=SellerStatusError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(SellerStatusFailedData(error=SellerStatusError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(SellerStatusSuccessData(is_enabled=account.charges_enabled is True))

    @Result.shield_exception()
    def create_transfer(self, input: TransferData) -> Result[TransferResult, FatalError]:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            transfers = stripe.Transfer.list(transfer_group=input.group, limit=1)
            if len(transfers.data) > 0:
                transfer = transfers.data[0]
                log.info("already transferred", external_id=transfer.id, group=input.group)
            else:
                transfer = stripe.Transfer.create(
                    amount=input.amount,
                    currency=input.currency.value.lower(),
                    destination=input.seller_external_id,
                    transfer_group=input.group,
                    idempotency_key=input.idempotency_key,
                )
            balance = stripe.BalanceTransaction.retrieve(stripe_id(transfer.balance_transaction))
        except stripe.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.ok(TransferFailedData(error=TransferError.NETWORK_ERROR, message=str(e)))
        except stripe.StripeError as e:
            log.error("api error", exc=e)
            return Result.ok(TransferFailedData(error=TransferError.PROVIDER_REJECTED, message=str(e)))

        return Result.ok(TransferSuccessData(external_id=transfer.id, balance=convert_stripe_balance(balance)))


def stripe_event_content(event_type: WebhookEventType, obj: dict[str, Any]) -> tuple[str, PaymentEventContent] | None:
    match event_type:
        case WebhookEventType.SUBSCRIPTION_CREATED | WebhookEventType.SUBSCRIPTION_UPDATED | WebhookEventType.SUBSCRIPTION_CANCELED:
            subscription = stripe.Subscription.construct_from(obj, stripe.api_key)
            return subscription.id, convert_stripe_subscription(subscription)
        case WebhookEventType.PAYMENT_SUCCEEDED:
            invoice = stripe.Invoice.construct_from(obj, stripe.api_key)
            if invoice.amount_paid == 0:
                return None

            payment_intent_id = stripe_invoice_payment_intent_id(invoice, "paid")
            if len(payment_intent_id) == 0:
                return None

            payment_intent, charge, balance, transfer_balance = stripe_payment_balances(payment_intent_id)
            if transfer_balance is None:
                return payment_intent.id, convert_stripe_paid(invoice, balance, [])

            return payment_intent.id, convert_stripe_paid(invoice, balance, [transfer_balance])
        case WebhookEventType.PAYMENT_FAILED:
            invoice = stripe.Invoice.construct_from(obj, stripe.api_key)
            payment_intent_id = stripe_invoice_payment_intent_id(invoice, "open")
            if len(payment_intent_id) == 0:
                return None

            return payment_intent_id, convert_stripe_failed(invoice)
        case WebhookEventType.REFUND_ISSUED:
            charge = stripe.Charge.construct_from(obj, stripe.api_key)
            payment_intent_id = stripe_id(charge.payment_intent)
            if len(payment_intent_id) == 0:
                return None

            refunds = list(stripe.Refund.list(charge=charge.id, expand=["data.balance_transaction", "data.transfer_reversal.balance_transaction"]).auto_paging_iter())
            balances = [convert_stripe_balance(r.balance_transaction) for r in refunds if isinstance(r.balance_transaction, stripe.BalanceTransaction)]
            reversals = [r.transfer_reversal for r in refunds if isinstance(r.transfer_reversal, stripe.TransferReversal)]
            transfer_balances = [convert_stripe_balance(r.balance_transaction) for r in reversals if isinstance(r.balance_transaction, stripe.BalanceTransaction)]
            return payment_intent_id, RefundContentData(balances=balances, transfer_balances=transfer_balances)
        case WebhookEventType.PAYOUT_PAID:
            payout = stripe.Payout.construct_from(obj, stripe.api_key)
            balance_transactions = stripe.BalanceTransaction.list(payout=payout.id).auto_paging_iter()
            balance_external_ids = [b.id for b in balance_transactions if b.type != "payout"]
            return payout.id, convert_stripe_payout(payout, balance_external_ids)
        case WebhookEventType.PURCHASE_SUCCEEDED:
            session = stripe.checkout.Session.construct_from(obj, stripe.api_key)
            payment_intent_id = stripe_id(session.payment_intent)
            if session.mode != "payment" or session.payment_status != "paid" or len(payment_intent_id) == 0:
                return None

            payment_intent, charge, balance, transfer_balance = stripe_payment_balances(payment_intent_id)
            if transfer_balance is None:
                return payment_intent.id, convert_stripe_ad(session, payment_intent, charge, balance)

            return payment_intent.id, convert_stripe_purchase(session, payment_intent, charge, balance, transfer_balance)
        case WebhookEventType.AD_SHARE_PAID:
            return None
        case _:
            assert_never(event_type)


def stripe_payment_balances(payment_intent_id: str) -> tuple[stripe.PaymentIntent, stripe.Charge, stripe.BalanceTransaction, stripe.BalanceTransaction | None]:
    payment_intent = stripe.PaymentIntent.retrieve(payment_intent_id, expand=["latest_charge.balance_transaction", "latest_charge.transfer.balance_transaction"])
    charge = payment_intent.latest_charge
    if not isinstance(charge, stripe.Charge) or not isinstance(charge.balance_transaction, stripe.BalanceTransaction):
        raise ValueError(f"balance_transaction missing payment_intent={payment_intent.id}")

    transfer = getattr(charge, "transfer", None)
    if transfer is None:
        return payment_intent, charge, charge.balance_transaction, None

    if not isinstance(transfer, stripe.Transfer) or not isinstance(transfer.balance_transaction, stripe.BalanceTransaction):
        raise ValueError(f"transfer missing payment_intent={payment_intent.id}")

    return payment_intent, charge, charge.balance_transaction, transfer.balance_transaction


def stripe_invoice_payment_intent_id(invoice: stripe.Invoice, status: str) -> str:
    payments = stripe.InvoicePayment.list(invoice=invoice.id, status=status)
    payment_intent_ids = [stripe_id(p.payment.payment_intent) for p in payments.data if p.payment.payment_intent is not None]
    if len(payment_intent_ids) == 0:
        return ""
    return payment_intent_ids[0]

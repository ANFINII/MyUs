from datetime import datetime, timezone
from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.domain.payment.provider.data import CancelFailedData, CancelSuccessData, CheckoutCreatedData, CheckoutFailedData, PaymentMethodSessionCreatedData, PaymentMethodSessionFailedData, PlanChangeFailedData, PlanChangeSuccessData, RefundFailedData, RefundSuccessData, RevokeFailedData, RevokeSuccessData, SellerOnboardCreatedData, SellerOnboardFailedData, WebhookVerifiedData, WebhookVerifyFailedData
from myus.usecase.manage.advertise.core import get_manage_advertise_price
from myus.usecase.payment.core import cancel_advertise, cancel_subscription, change_plan, create_advertise_checkout, create_checkout, create_payment_method_session, create_product_checkout, get_plan_prices, get_seller, get_subscription, onboard_seller, receive_payment_event, revoke_cancellation, verify_webhook
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.advertise import AdvertiseFormat
from myus.utils.enum.i18n import Region
from myus.utils.enum.payment import PaymentProvider, RefundError, SubscriptionStatus, WebhookVerifyError
from .auth import auth_check
from .schema.advertise import AdvertisePriceOut
from .schema.common import ErrorOut, ErrorType
from .schema.payment import MoneyOut, PaymentAdvertiseCancelIn, PaymentAdvertiseCancelOut, PaymentAdvertiseCheckoutIn, PaymentCancelOut, PaymentChangeIn, PaymentCheckoutIn, PaymentCheckoutOut, PaymentMethodIn, PaymentMethodOut, PaymentPlanOut, PaymentProductCheckoutIn, PaymentSellerOnboardIn, PaymentSellerOnboardOut, PaymentSellerOut, PaymentSubscriptionOut, PaymentWebhookOut


class PaymentAPI:
    """料金プランAPI"""

    router = Router()

    @staticmethod
    @router.get("/subscription", response={200: PaymentSubscriptionOut, 400: ErrorOut, 500: ErrorOut})
    def subscription(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        subscription_ret = get_subscription(user_id)
        if subscription_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        subscription = subscription_ret.ok_value
        if subscription is None:
            return 200, PaymentSubscriptionOut(is_canceled=False, is_past_due=False, period_ends_at=datetime.min.replace(tzinfo=timezone.utc))

        is_canceled = subscription.canceled_at != datetime.min.replace(tzinfo=timezone.utc)
        is_past_due = subscription.status == SubscriptionStatus.PAST_DUE
        return 200, PaymentSubscriptionOut(is_canceled=is_canceled, is_past_due=is_past_due, period_ends_at=subscription.period_ends_at)

    @staticmethod
    @router.get("/plans", response={200: list[PaymentPlanOut], 400: ErrorOut, 500: ErrorOut})
    def plans(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        plans_ret = get_plan_prices(user_id)
        if plans_ret.is_err:
            message = plans_ret.err_value.message
            match plans_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(plans_ret.err_value)

        plans = plans_ret.ok_value
        return 200, [PaymentPlanOut(name=p.name, price=MoneyOut(amount=p.price.amount, currency=p.price.currency)) for p in plans]

    @staticmethod
    @router.post("/checkout", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def checkout(request: HttpRequest, input: PaymentCheckoutIn):
        log.info("request", plan=input.plan, locale=input.locale.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        checkout_ret = create_checkout(user_id, input.plan, input.locale)
        if checkout_ret.is_err:
            message = checkout_ret.err_value.message
            match checkout_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(checkout_ret.err_value)

        checkout = checkout_ret.ok_value
        match checkout:
            case CheckoutCreatedData(session=session):
                return 200, PaymentCheckoutOut(url=session.redirect_url)
            case CheckoutFailedData(error=error, message=message):
                log.error("checkout failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.checkoutFailed")

    @staticmethod
    @router.post("/checkout/product", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def checkout_product(request: HttpRequest, input: PaymentProductCheckoutIn):
        log.info("request", product_ulid=input.product_ulid, locale=input.locale.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        checkout_ret = create_product_checkout(user_id, input.product_ulid, input.locale)
        if checkout_ret.is_err:
            message = checkout_ret.err_value.message
            match checkout_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(checkout_ret.err_value)

        checkout = checkout_ret.ok_value
        match checkout:
            case CheckoutCreatedData(session=session):
                return 200, PaymentCheckoutOut(url=session.redirect_url)
            case CheckoutFailedData(error=error, message=message):
                log.error("checkout failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.checkoutFailed")

    @staticmethod
    @router.get("/advertise/price", response={200: AdvertisePriceOut, 400: ErrorOut, 500: ErrorOut})
    def advertise_price(request: HttpRequest, weeks: int, format: AdvertiseFormat, regions: Query[list[Region]]):
        log.info("request", weeks=weeks, format=format.value, regions=[r.value for r in regions])

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        price_ret = get_manage_advertise_price(user_id, weeks, format, regions)
        if price_ret.is_err:
            message = price_ret.err_value.message
            match price_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(price_ret.err_value)

        price = price_ret.ok_value
        return 200, AdvertisePriceOut(
            rate=price.rate,
            weekly=MoneyOut(amount=price.weekly.amount, currency=price.weekly.currency),
            price=MoneyOut(amount=price.price.amount, currency=price.price.currency),
        )

    @staticmethod
    @router.post("/checkout/advertise", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def checkout_advertise(request: HttpRequest, input: PaymentAdvertiseCheckoutIn):
        log.info("request", advertise_ulid=input.advertise_ulid, locale=input.locale.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        checkout_ret = create_advertise_checkout(user_id, input.advertise_ulid, input.locale)
        if checkout_ret.is_err:
            message = checkout_ret.err_value.message
            match checkout_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(checkout_ret.err_value)

        checkout = checkout_ret.ok_value
        match checkout:
            case CheckoutCreatedData(session=session):
                return 200, PaymentCheckoutOut(url=session.redirect_url)
            case CheckoutFailedData(error=error, message=message):
                log.error("checkout failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.checkoutFailed")

    @staticmethod
    @router.post("/advertise/cancel", response={200: PaymentAdvertiseCancelOut, 400: ErrorOut, 500: ErrorOut})
    def cancel_advertise(request: HttpRequest, input: PaymentAdvertiseCancelIn):
        log.info("request", advertise_ulid=input.advertise_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        cancel_ret = cancel_advertise(user_id, input.advertise_ulid)
        if cancel_ret.is_err:
            message = cancel_ret.err_value.message
            match cancel_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(cancel_ret.err_value)

        refund = cancel_ret.ok_value
        match refund:
            case RefundSuccessData(amount=amount):
                return 200, PaymentAdvertiseCancelOut(refund=MoneyOut(amount=amount.amount, currency=amount.currency))
            case RefundFailedData(error=RefundError.NETWORK_ERROR, message=message):
                log.error("refund result unknown", message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.advertiseCancelUnknown")
            case RefundFailedData(error=error, message=message):
                log.error("refund failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.advertiseCancelFailed")

    @staticmethod
    @router.post("/webhook", response={200: PaymentWebhookOut, 400: ErrorOut, 500: ErrorOut})
    def webhook(request: HttpRequest):
        payload = request.body
        signature = request.META.get("HTTP_STRIPE_SIGNATURE", "")

        verify_ret = verify_webhook(PaymentProvider.STRIPE, payload, signature)
        if verify_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        verification = verify_ret.ok_value
        match verification:
            case WebhookVerifyFailedData(error=WebhookVerifyError.UNSUPPORTED_EVENT, message=message):
                log.info("unsupported event", message=message)
                return 200, PaymentWebhookOut(message="Unsupported event type")
            case WebhookVerifyFailedData(error=error, message=message):
                log.warning("verify failed", error=error.value, message=message)
                return 400, ErrorOut(type=ErrorType.VALIDATION, message="Invalid webhook")
            case WebhookVerifiedData(event=event):
                log.info("verified", event_id=event.event_id, event_type=event.event_type.value)

                receive_ret = receive_payment_event(event)
                if receive_ret.is_err:
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

                is_received = receive_ret.ok_value
                if not is_received:
                    return 200, PaymentWebhookOut(message="Already processed")

                return 200, PaymentWebhookOut(message="OK")

    @staticmethod
    @router.post("/cancel", response={200: PaymentCancelOut, 400: ErrorOut, 500: ErrorOut})
    def cancel(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        cancel_ret = cancel_subscription(user_id)
        if cancel_ret.is_err:
            message = cancel_ret.err_value.message
            match cancel_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(cancel_ret.err_value)

        cancellation = cancel_ret.ok_value
        match cancellation:
            case CancelSuccessData(canceled_at=canceled_at, period_ends_at=period_ends_at):
                return 200, PaymentCancelOut(canceled_at=canceled_at, period_ends_at=period_ends_at)
            case CancelFailedData(error=error, message=message):
                log.error("cancel failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.cancelFailed")

    @staticmethod
    @router.post("/cancel/revoke", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def revoke(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        revoke_ret = revoke_cancellation(user_id)
        if revoke_ret.is_err:
            message = revoke_ret.err_value.message
            match revoke_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(revoke_ret.err_value)

        revoke = revoke_ret.ok_value
        match revoke:
            case RevokeSuccessData():
                return 200, None
            case RevokeFailedData(error=error, message=message):
                log.error("cancel revoke failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.cancellationRevokeFailed")

    @staticmethod
    @router.post("/change", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def change(request: HttpRequest, input: PaymentChangeIn):
        log.info("request", plan=input.plan)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        change_ret = change_plan(user_id, input.plan)
        if change_ret.is_err:
            message = change_ret.err_value.message
            match change_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(change_ret.err_value)

        change = change_ret.ok_value
        match change:
            case PlanChangeSuccessData():
                return 200, None
            case PlanChangeFailedData(error=error, message=message):
                log.error("plan change failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.planChangeFailed")

    @staticmethod
    @router.post("/method", response={200: PaymentMethodOut, 400: ErrorOut, 500: ErrorOut})
    def method(request: HttpRequest, input: PaymentMethodIn):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        session_ret = create_payment_method_session(user_id, input.locale)
        if session_ret.is_err:
            message = session_ret.err_value.message
            match session_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(session_ret.err_value)

        session = session_ret.ok_value
        match session:
            case PaymentMethodSessionCreatedData(redirect_url=redirect_url):
                return 200, PaymentMethodOut(url=redirect_url)
            case PaymentMethodSessionFailedData(error=error, message=message):
                log.error("payment method session failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.paymentMethodFailed")

    @staticmethod
    @router.get("/seller", response={200: PaymentSellerOut, 400: ErrorOut, 500: ErrorOut})
    def seller(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        seller_ret = get_seller(user_id)
        if seller_ret.is_err:
            message = seller_ret.err_value.message
            match seller_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(seller_ret.err_value)

        seller = seller_ret.ok_value
        return 200, PaymentSellerOut(is_available=seller.is_available, is_registered=seller.is_registered, is_enabled=seller.is_enabled, currency=seller.currency)

    @staticmethod
    @router.post("/seller/onboard", response={200: PaymentSellerOnboardOut, 400: ErrorOut, 500: ErrorOut})
    def seller_onboard(request: HttpRequest, input: PaymentSellerOnboardIn):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        onboard_ret = onboard_seller(user_id, input.locale)
        if onboard_ret.is_err:
            message = onboard_ret.err_value.message
            match onboard_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(onboard_ret.err_value)

        onboard = onboard_ret.ok_value
        match onboard:
            case SellerOnboardCreatedData(redirect_url=redirect_url):
                return 200, PaymentSellerOnboardOut(url=redirect_url)
            case SellerOnboardFailedData(error=error, message=message):
                log.error("seller onboard failed", error=error.value, message=message)
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.sellerOnboardFailed")

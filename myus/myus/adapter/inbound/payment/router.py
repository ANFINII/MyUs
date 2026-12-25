from datetime import date, datetime, timezone
from typing import assert_never
from ninja import Query, Router
from django.http import HttpRequest
from myus.domain.payment.provider.data import CancelFailedData, CancelSuccessData, CheckoutCreatedData, CheckoutFailedData, PaymentMethodSessionCreatedData, PaymentMethodSessionFailedData, PlanChangeFailedData, PlanChangeSuccessData, RevokeFailedData, RevokeSuccessData, SellerOnboardCreatedData, SellerOnboardFailedData, WebhookVerifiedData, WebhookVerifyFailedData
from myus.domain.payment.subscription.validation import is_subscription_canceled
from myus.usecase.advertise.core import get_ad_price
from myus.usecase.payment.ad_share.core import enable_ad_share_channel, get_ad_share_channel, get_ad_share_works, get_ad_shares
from myus.usecase.payment.advertise.core import create_ad_checkout
from myus.usecase.payment.event.core import verify_webhook, receive_payment_event
from myus.usecase.payment.purchase.core import get_purchases, get_seller_purchases
from myus.usecase.payment.membership.core import get_membership, get_membership_joins, get_membership_members, save_membership, delete_membership, create_membership_checkout, cancel_membership
from myus.usecase.payment.seller.core import get_seller, onboard_seller, get_sales
from myus.usecase.payment.subscription.core import get_subscription, get_plan_prices, create_checkout, change_plan, create_payment_method_session, cancel_subscription, revoke_cancellation
from myus.usecase.product.core import create_product_checkout
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.enum.payment import PaymentProvider, SubscriptionStatus, WebhookVerifyError
from myus.utils.functions.common import create_url
from .schema import MoneyOut, PaymentSubscriptionCheckoutIn, PaymentSubscriptionIn, PaymentMethodIn, PaymentSubscriptionOut, PaymentPlanOut, PaymentCheckoutOut, PaymentCancelOut, PaymentMethodOut, PaymentProductCheckoutIn, PaymentMembershipIn, PaymentMembershipChannelIn, PaymentMembershipCheckoutIn, PaymentMembershipOut, PaymentMembershipJoinOut, PaymentMembershipMemberOut, PaymentAdvertiseCheckoutIn, PaymentAdvertiseShareOut, PaymentAdvertiseShareWorkOut, PaymentAdvertiseShareChannelIn, PaymentAdvertiseShareChannelOut, PaymentSellerOnboardIn, PaymentSellerOut, PaymentSaleOut, PaymentPurchaseOut, PaymentSellerPurchaseOut, PaymentSellerOnboardOut, PaymentWebhookOut
from ..advertise.schema import AdvertisePriceIn, AdvertisePriceOut
from ..auth.router import auth_check
from ..channel.convert import convert_channel
from ..common.schema import ErrorOut


class PaymentAPI:
    """PaymentAPI"""

    router = Router()

    @staticmethod
    @router.get("/plan", response={200: list[PaymentPlanOut], 400: ErrorOut, 500: ErrorOut})
    def list_plan(request: HttpRequest):
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        plans_ret = get_plan_prices()
        if plans_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        plans = plans_ret.ok_value
        return 200, [PaymentPlanOut(name=p.name, price=MoneyOut(amount=p.price.amount, currency=p.price.currency)) for p in plans]

    @staticmethod
    @router.post("/subscription/checkout", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def create_subscription_checkout(request: HttpRequest, input: PaymentSubscriptionCheckoutIn):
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
    @router.get("/subscription", response={200: PaymentSubscriptionOut, 400: ErrorOut, 500: ErrorOut})
    def get_subscription(request: HttpRequest):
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

        is_canceled = is_subscription_canceled(subscription)
        is_past_due = subscription.status == SubscriptionStatus.PAST_DUE
        return 200, PaymentSubscriptionOut(is_canceled=is_canceled, is_past_due=is_past_due, period_ends_at=subscription.period_ends_at)

    @staticmethod
    @router.put("/subscription", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def update_subscription(request: HttpRequest, input: PaymentSubscriptionIn):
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
    @router.post("/subscription/cancel", response={200: PaymentCancelOut, 400: ErrorOut, 500: ErrorOut})
    def create_subscription_cancel(request: HttpRequest):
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
    @router.delete("/subscription/cancel", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def delete_subscription_cancel(request: HttpRequest):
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
                return 500, ErrorOut(type=ErrorType.INTERNAL, message="error.cancelRevokeFailed")

    @staticmethod
    @router.post("/method", response={200: PaymentMethodOut, 400: ErrorOut, 500: ErrorOut})
    def create_method(request: HttpRequest, input: PaymentMethodIn):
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
    @router.post("/product/checkout", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def create_product_checkout(request: HttpRequest, input: PaymentProductCheckoutIn):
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
    @router.get("/membership", response={200: PaymentMembershipOut, 400: ErrorOut, 500: ErrorOut})
    def get_membership(request: HttpRequest, channel: str):
        log.info("request", channel=channel)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        membership_ret = get_membership(user_id, channel)
        if membership_ret.is_err:
            message = membership_ret.err_value.message
            match membership_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(membership_ret.err_value)

        membership = membership_ret.ok_value
        price = MoneyOut(amount=membership.price.amount, currency=membership.price.currency) if membership.price is not None else None
        return 200, PaymentMembershipOut(price=price, description=membership.description, member_count=membership.member_count, banner=create_url(membership.banner), is_closed=membership.is_closed, is_member=membership.is_member, is_canceled=membership.is_canceled, period_ends_at=membership.period_ends_at)

    @staticmethod
    @router.get("/membership/join", response={200: list[PaymentMembershipJoinOut], 400: ErrorOut, 500: ErrorOut})
    def list_membership_join(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_membership_joins(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        joins = ret.ok_value
        return 200, [PaymentMembershipJoinOut(channel=convert_channel(j.channel), price=MoneyOut(amount=j.price.amount, currency=j.price.currency), started_at=j.started_at, period_ends_at=j.period_ends_at, is_canceled=j.is_canceled) for j in joins]

    @staticmethod
    @router.get("/membership/member", response={200: list[PaymentMembershipMemberOut], 400: ErrorOut, 500: ErrorOut})
    def list_membership_member(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_membership_members(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        members = ret.ok_value
        return 200, [PaymentMembershipMemberOut(started_at=m.started_at, months=m.months, is_canceled=m.is_canceled) for m in members]

    @staticmethod
    @router.post("/membership/checkout", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def create_membership_checkout(request: HttpRequest, input: PaymentMembershipCheckoutIn):
        log.info("request", channel_ulid=input.channel_ulid, locale=input.locale.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        checkout_ret = create_membership_checkout(user_id, input.channel_ulid, input.locale)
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
    @router.post("/membership", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def save_membership(request: HttpRequest, input: PaymentMembershipIn):
        log.info("request", channel_ulid=input.channel_ulid, price=input.price)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        save_ret = save_membership(user_id, input.channel_ulid, input.price, input.description)
        if save_ret.is_err:
            message = save_ret.err_value.message
            match save_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(save_ret.err_value)

        return 200, None

    @staticmethod
    @router.post("/membership/cancel", response={200: PaymentCancelOut, 400: ErrorOut, 500: ErrorOut})
    def create_membership_cancel(request: HttpRequest, input: PaymentMembershipChannelIn):
        log.info("request", channel_ulid=input.channel_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        cancel_ret = cancel_membership(user_id, input.channel_ulid)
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
    @router.delete("/membership", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def delete_membership(request: HttpRequest, input: PaymentMembershipChannelIn):
        log.info("request", channel_ulid=input.channel_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_membership(user_id, input.channel_ulid)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, None

    @staticmethod
    @router.get("/advertise/price", response={200: AdvertisePriceOut, 400: ErrorOut, 500: ErrorOut})
    def get_advertise_price(request: HttpRequest, input: Query[AdvertisePriceIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        price_ret = get_ad_price(user_id, input.weeks, input.format, input.regions)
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
    @router.post("/advertise/checkout", response={200: PaymentCheckoutOut, 400: ErrorOut, 500: ErrorOut})
    def create_advertise_checkout(request: HttpRequest, input: PaymentAdvertiseCheckoutIn):
        log.info("request", advertise_ulid=input.advertise_ulid, locale=input.locale.value)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        checkout_ret = create_ad_checkout(user_id, input.advertise_ulid, input.locale)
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
    @router.get("/advertise/share", response={200: list[PaymentAdvertiseShareOut], 400: ErrorOut, 500: ErrorOut})
    def list_advertise_share(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        shares_ret = get_ad_shares(user_id)
        if shares_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        shares = shares_ret.ok_value
        return 200, [PaymentAdvertiseShareOut(month=s.month, amount=s.amount, transfer_amount=s.transfer_amount, is_estimated=s.is_estimated, transferred_at=s.transferred_at) for s in shares]

    @staticmethod
    @router.get("/advertise/share/work", response={200: list[PaymentAdvertiseShareWorkOut], 400: ErrorOut, 500: ErrorOut})
    def list_advertise_share_work(request: HttpRequest, month: date):
        log.info("request", month=month)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        works_ret = get_ad_share_works(user_id, month)
        if works_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        works = works_ret.ok_value
        return 200, [PaymentAdvertiseShareWorkOut(media_type=w.media_type, ulid=w.ulid, title=w.title, play_count=w.play_count, click_count=w.click_count, amount=w.amount, channel=convert_channel(w.channel)) for w in works]

    @staticmethod
    @router.get("/advertise/share/channel", response={200: PaymentAdvertiseShareChannelOut, 400: ErrorOut, 500: ErrorOut})
    def get_advertise_share_channel(request: HttpRequest, channel: str):
        log.info("request", channel=channel)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        share_channel_ret = get_ad_share_channel(user_id, channel)
        if share_channel_ret.is_err:
            message = share_channel_ret.err_value.message
            match share_channel_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(share_channel_ret.err_value)

        share_channel = share_channel_ret.ok_value
        return 200, PaymentAdvertiseShareChannelOut(subscriber_count=share_channel.subscriber_count, view_count=share_channel.view_count, can_enable=share_channel.can_enable, status=share_channel.status, started_at=share_channel.started_at)

    @staticmethod
    @router.post("/advertise/share/channel", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def create_advertise_share_channel(request: HttpRequest, input: PaymentAdvertiseShareChannelIn):
        log.info("request", channel_ulid=input.channel_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        enable_ret = enable_ad_share_channel(user_id, input.channel_ulid)
        if enable_ret.is_err:
            message = enable_ret.err_value.message
            match enable_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(enable_ret.err_value)

        return 200, None

    @staticmethod
    @router.get("/seller", response={200: PaymentSellerOut, 400: ErrorOut, 500: ErrorOut})
    def get_seller(request: HttpRequest):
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
        return 200, PaymentSellerOut(currency=seller.currency, is_available=seller.is_available, can_register=seller.can_register, is_registered=seller.is_registered, is_enabled=seller.is_enabled)

    @staticmethod
    @router.post("/seller/onboard", response={200: PaymentSellerOnboardOut, 400: ErrorOut, 500: ErrorOut})
    def create_seller_onboard(request: HttpRequest, input: PaymentSellerOnboardIn):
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

    @staticmethod
    @router.get("/seller/sale", response={200: list[PaymentSaleOut], 400: ErrorOut, 500: ErrorOut})
    def list_seller_sale(request: HttpRequest, year: int):
        log.info("request", year=year)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_sales(user_id, year)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        sales = ret.ok_value
        return 200, [PaymentSaleOut(entry_type=s.entry_type, payment_type=s.payment_type, currency=s.currency, amount=s.amount, fee=s.fee, earning=s.earning, occurred_at=s.occurred_at) for s in sales]

    @staticmethod
    @router.get("/seller/purchase", response={200: list[PaymentSellerPurchaseOut], 400: ErrorOut, 500: ErrorOut})
    def list_seller_purchase(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_seller_purchases(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        purchases = ret.ok_value
        return 200, [PaymentSellerPurchaseOut(media_type=p.media_type, ulid=p.ulid, title=p.title, thumbnail=p.thumbnail, currency=p.currency, amount=p.amount, fee=p.fee, earning=p.earning, created_at=p.created_at, channel=convert_channel(p.channel)) for p in purchases]

    @staticmethod
    @router.get("/purchase", response={200: list[PaymentPurchaseOut], 400: ErrorOut, 500: ErrorOut})
    def list_purchase(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_purchases(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        purchases = ret.ok_value
        return 200, [PaymentPurchaseOut(media_type=p.media_type, ulid=p.ulid, title=p.title, thumbnail=p.thumbnail, currency=p.currency, amount=p.amount, expires_at=p.expires_at, created_at=p.created_at, channel=convert_channel(p.channel)) for p in purchases]

    @staticmethod
    @router.post("/webhook", response={200: PaymentWebhookOut, 400: ErrorOut, 500: ErrorOut})
    def create_webhook(request: HttpRequest):
        payload = request.body
        signature = request.META.get("HTTP_STRIPE_SIGNATURE", "")

        verify_ret = verify_webhook(PaymentProvider.STRIPE, payload, signature)
        if verify_ret.is_err:
            log.error("webhook verify failed", message=verify_ret.err_value.message)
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
                    log.error("webhook receive failed", event_id=event.event_id, message=receive_ret.err_value.message)
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

                is_received = receive_ret.ok_value
                if not is_received:
                    return 200, PaymentWebhookOut(message="Already processed")

                return 200, PaymentWebhookOut(message="OK")

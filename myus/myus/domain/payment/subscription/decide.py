from datetime import datetime, timezone
from typing import assert_never
from myus.utils.common.result import Result, ValidateError, ValidationError
from myus.utils.enum.payment import CancelError, SubscriptionStatus
from .event import SubscriptionActivated, SubscriptionCancellationScheduled, SubscriptionCancellationRevoked, SubscriptionCancellationRequested, SubscriptionCancellationFailed, SubscriptionEnded, SubscriptionEvent, SubscriptionOpened, SubscriptionPaymentPastDue, SubscriptionPriceChanged, SubscriptionRenewed
from .state import ActiveSubscription, EndedSubscription, IncompleteSubscription, PastDueSubscription, SubscriptionDetail, SubscriptionState
from ..event.data import ProviderSubscriptionData


def accept_provider_state(state: SubscriptionState | None, provider: ProviderSubscriptionData, price_ulid: str, occurred_at: datetime) -> Result[list[SubscriptionEvent], ValidateError]:
    detail = convert_detail(provider, price_ulid)
    if state is None:
        return Result.ok([SubscriptionOpened(status=provider.status, detail=detail)])

    if isinstance(state, EndedSubscription) or occurred_at < state.last_occurred_at:
        return Result.ok([])

    events: list[SubscriptionEvent] = []
    if detail.product_code != state.detail.product_code or detail.price_ulid != state.detail.price_ulid or detail.price != state.detail.price:
        events.append(SubscriptionPriceChanged(product_code=detail.product_code, price_ulid=detail.price_ulid, price=detail.price))

    is_period_changed = detail.period_ends_at != state.detail.period_ends_at
    match provider.status:
        case SubscriptionStatus.INCOMPLETE:
            return Result.ok([])
        case SubscriptionStatus.ACTIVE:
            match state:
                case IncompleteSubscription() | PastDueSubscription():
                    events.append(SubscriptionActivated(period_ends_at=detail.period_ends_at))
                case ActiveSubscription():
                    if is_period_changed:
                        events.append(SubscriptionRenewed(period_ends_at=detail.period_ends_at))
        case SubscriptionStatus.PAST_DUE:
            match state:
                case IncompleteSubscription():
                    events.extend([SubscriptionActivated(period_ends_at=detail.period_ends_at), SubscriptionPaymentPastDue()])
                case ActiveSubscription():
                    if is_period_changed:
                        events.append(SubscriptionRenewed(period_ends_at=detail.period_ends_at))
                    events.append(SubscriptionPaymentPastDue())
                case PastDueSubscription():
                    if is_period_changed:
                        events.append(SubscriptionRenewed(period_ends_at=detail.period_ends_at))
        case SubscriptionStatus.CANCELED | SubscriptionStatus.EXPIRED:
            events.append(SubscriptionEnded(status=provider.status, canceled_at=detail.canceled_at))
            return Result.ok(events)
        case _:
            assert_never(provider.status)

    if detail.canceled_at != state.detail.canceled_at:
        if detail.canceled_at == datetime.min.replace(tzinfo=timezone.utc):
            events.append(SubscriptionCancellationRevoked())
        else:
            events.append(SubscriptionCancellationScheduled(canceled_at=detail.canceled_at))
    return Result.ok(events)


def request_cancellation(state: SubscriptionState | None) -> Result[list[SubscriptionEvent], ValidateError]:
    match state:
        case ActiveSubscription() | PastDueSubscription():
            if state.detail.canceled_at != datetime.min.replace(tzinfo=timezone.utc):
                return Result.err(ValidationError("error.subscriptionNotFound"))

            if len(state.cancellation_request_id) > 0:
                return Result.ok([])

            return Result.ok([SubscriptionCancellationRequested()])
        case None | IncompleteSubscription() | EndedSubscription():
            return Result.err(ValidationError("error.subscriptionNotFound"))
        case _:
            assert_never(state)


def fail_cancellation(state: SubscriptionState | None, error: CancelError) -> Result[list[SubscriptionEvent], ValidateError]:
    match state:
        case ActiveSubscription() | PastDueSubscription():
            if len(state.cancellation_request_id) == 0:
                return Result.ok([])

            return Result.ok([SubscriptionCancellationFailed(error=error)])
        case None | IncompleteSubscription() | EndedSubscription():
            return Result.ok([])
        case _:
            assert_never(state)


def convert_detail(provider: ProviderSubscriptionData, price_ulid: str) -> SubscriptionDetail:
    return SubscriptionDetail(
        external_id=provider.external_id,
        customer_id=provider.customer_id,
        user_ulid=provider.user_ulid,
        provider=provider.provider,
        product_code=provider.product_code,
        price=provider.price,
        started_at=provider.started_at,
        period_ends_at=provider.period_ends_at,
        canceled_at=provider.canceled_at,
        price_ulid=price_ulid,
    )

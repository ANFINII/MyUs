from dataclasses import replace
from datetime import datetime, timedelta, timezone
from typing import assert_never
from django.utils.timezone import localdate
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption as AdvertiseFilterOption, PageOption as AdvertisePageOption, SortOption as AdvertiseSortOption
from myus.domain.payment.event.data import AdvertisePaidContentData, BalanceData, PaymentEventData, PaymentFailedContentData, PaymentPaidContentData, PayoutContentData, ProviderSubscriptionData, PurchasePaidContentData, RefundContentData
from myus.domain.payment.event.interface import FilterOption as PaymentEventFilterOption, PageOption as PaymentEventPageOption, SortOption as PaymentEventSortOption, PaymentEventInterface
from myus.domain.payment.ledger.event import LedgerEntryRecorded
from myus.domain.payment.payout.state import PayoutDetail
from myus.domain.payment.purchase.data import PurchaseData
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.domain.payment.transaction.state import TransactionDetail
from myus.domain.product.data import PriceData
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, Result
from myus.utils.enum.advertise import AdStatus
from myus.utils.enum.payment import LedgerEntryType
from myus.utils.functions.payment import included_tax
from ..common import TAX_RATE
from ..ledger.convert import save_recorded_ledger_data, save_linked_ledger_data, save_ledger_projection_data, delete_ledger_projection_data
from ..payout.convert import save_provider_payout_data, save_payout_projection_data, delete_payout_projection_data
from ..subscription.convert import NOTICE_RECENT, notify_payment_failed_data, save_provider_subscription_data, save_subscription_projection_data, delete_subscription_projection_data
from ..transaction.convert import save_captured_transaction_data, save_refunded_transaction_data, save_transaction_projection_data, delete_transaction_projection_data
from ...product.convert import find_price, get_price_product_data, get_purchase_expires_at_data, product_code, purchase_price
from ...user.core import get_user_data


REPLAY_BATCH_SIZE = 100
PAYMENT_EVENT_MAX_ATTEMPTS = 30


@Result.shield_exception()
def save_payment_event_data(event: PaymentEventData) -> Result[int | None, FatalError]:
    repo = injector.get(PaymentEventInterface)
    filter = PaymentEventFilterOption(provider=event.provider.value, event_id=event.event_id)
    ids_ret = repo.get_ids(filter, PaymentEventSortOption(), PaymentEventPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        log.info("already recorded", event_id=event.event_id)
        return Result.ok(None)

    save_ret = repo.bulk_save([event])
    if save_ret.is_err:
        saved_ids_ret = repo.get_ids(filter, PaymentEventSortOption(), PaymentEventPageOption(limit=1))
        if saved_ids_ret.is_err:
            return Result.err(saved_ids_ret.err_value)

        saved_ids = saved_ids_ret.ok_value
        if len(saved_ids) > 0:
            log.info("recorded by another request", event_id=event.event_id)
            return Result.ok(None)

        return Result.err(save_ret.err_value)

    new_ids = save_ret.ok_value
    return Result.ok(new_ids[0])


@Result.shield_exception()
def apply_payment_event(event: PaymentEventData) -> Result[None, CommandError]:
    match event.content:
        case ProviderSubscriptionData() as provider_subscription:
            subscription_ret = save_provider_subscription_data(provider_subscription, event.occurred_at)
            if subscription_ret.is_err:
                return Result.err(subscription_ret.err_value)

            return Result.ok(None)
        case PaymentPaidContentData() as paid:
            ret = save_payment_data(event, paid)
        case PaymentFailedContentData() as failed:
            log.info("payment failed", external_id=event.external_id)
            if failed.attempt_count == 1 and len(failed.user_ulid) > 0 and len(failed.subscription_external_id) > 0 and datetime.now(timezone.utc) - event.occurred_at < NOTICE_RECENT:
                notify_ret = notify_payment_failed_data(event.provider, failed.user_ulid, failed.subscription_external_id)
                if notify_ret.is_err:
                    log.error("payment failed notice error", external_id=event.external_id, error=str(notify_ret.err_value))

            return Result.ok(None)
        case RefundContentData() as refund:
            ret = record_refund(event, refund)
        case PayoutContentData() as payout:
            payout_ret = save_payout_data(event, payout)
            if payout_ret.is_err:
                return Result.err(payout_ret.err_value)

            return Result.ok(None)
        case PurchasePaidContentData() as purchase:
            ret = save_purchase_data(event, purchase)
        case AdvertisePaidContentData() as advertise:
            ret = save_ad_paid_data(event, advertise)
        case _:
            assert_never(event.content)

    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_payment_data(event: PaymentEventData, paid: PaymentPaidContentData) -> Result[None, CommandError]:
    code = ""
    price_ulid = ""
    if len(paid.subscription_external_id) > 0:
        subscription_repo = injector.get(SubscriptionInterface)
        subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(provider=event.provider.value, external_id=paid.subscription_external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
        if subscription_ids_ret.is_err:
            return Result.err(subscription_ids_ret.err_value)

        subscription_ids = subscription_ids_ret.ok_value
        if len(subscription_ids) == 0:
            log.warning("subscription not yet recorded", external_id=event.external_id, subscription=paid.subscription_external_id)
            return Result.err(FatalError("Payment subscription not yet recorded"))

        subscriptions_ret = subscription_repo.bulk_get(subscription_ids)
        if subscriptions_ret.is_err:
            return Result.err(subscriptions_ret.err_value)

        subscriptions = subscriptions_ret.ok_value
        product_ret = get_price_product_data(subscriptions[0].price_id)
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

        product = product_ret.ok_value
        code = product_code(product) if product is not None else ""
        price = find_price(product, subscriptions[0].price_id) if product is not None else None
        price_ulid = price.ulid if price is not None else ""

    detail = TransactionDetail(
        external_id=event.external_id,
        customer_id=paid.customer_id,
        user_ulid=paid.user_ulid,
        subscription_external_id=paid.subscription_external_id,
        provider=event.provider,
        product_code=code,
        receipt_number=paid.receipt_number,
        currency=paid.balance.currency,
        paid_at=paid.balance.occurred_at,
        price_ulid=price_ulid,
    )
    transaction_ret = save_captured_transaction_data(detail, event.occurred_at)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    ledger_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.SALE, [paid.balance])
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    if len(paid.transfer_balances) > 0:
        transfer_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.TRANSFER, paid.transfer_balances)
        if transfer_ret.is_err:
            return Result.err(transfer_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=paid.balance.amount)
    return Result.ok(None)


@Result.shield_exception()
def save_purchase_data(event: PaymentEventData, purchase: PurchasePaidContentData) -> Result[None, CommandError]:
    user_ret = get_user_data(ulid=purchase.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=event.external_id, user_ulid=purchase.user_ulid)
        return Result.err(FatalError("Purchase user not found"))

    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(ulid=purchase.product_code), ProductSortOption(), ProductPageOption(limit=1))
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    product_ids = product_ids_ret.ok_value
    products_ret = product_repo.bulk_get(product_ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    price: PriceData | None = None
    if len(products) > 0:
        price = purchase_price(products[0], purchase.price_ulid, purchase.balance.occurred_at)

    detail = TransactionDetail(
        external_id=event.external_id,
        customer_id=purchase.customer_id,
        user_ulid=purchase.user_ulid,
        subscription_external_id="",
        provider=event.provider,
        product_code=purchase.product_code,
        receipt_number=purchase.receipt_number,
        currency=purchase.balance.currency,
        paid_at=purchase.balance.occurred_at,
        price_ulid=price.ulid if price is not None else "",
    )
    transaction_ret = save_captured_transaction_data(detail, event.occurred_at)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    sale_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.SALE, [purchase.balance])
    if sale_ret.is_err:
        return Result.err(sale_ret.err_value)

    transfer_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.TRANSFER, [purchase.transfer_balance])
    if transfer_ret.is_err:
        return Result.err(transfer_ret.err_value)

    if len(products) == 0:
        log.error("not found", external_id=event.external_id, product_code=purchase.product_code)
        return Result.ok(None)

    repo = injector.get(PurchaseInterface)
    purchase_ids_ret = repo.get_ids(PurchaseFilterOption(transaction_id=payment_transaction.id), PurchaseSortOption(), PurchasePageOption(limit=1))
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    if len(purchase_ids) == 0:
        if price is None:
            log.error("not found", external_id=event.external_id, price_ulid=purchase.price_ulid)
            return Result.ok(None)

        expires_at_ret = get_purchase_expires_at_data(products[0], payment_transaction.paid_at)
        if expires_at_ret.is_err:
            return Result.err(expires_at_ret.err_value)

        expires_at = expires_at_ret.ok_value
        purchase_data = PurchaseData(id=0, user_id=user.user.id, product_id=products[0].id, price_id=price.id, transaction_id=payment_transaction.id, expires_at=expires_at, created_at=datetime.min)
        purchase_save_ret = repo.bulk_save([purchase_data])
        if purchase_save_ret.is_err:
            return Result.err(purchase_save_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=purchase.balance.amount, product_code=purchase.product_code)
    return Result.ok(None)


@Result.shield_exception()
def save_ad_paid_data(event: PaymentEventData, paid: AdvertisePaidContentData) -> Result[None, CommandError]:
    user_ret = get_user_data(ulid=paid.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=event.external_id, user_ulid=paid.user_ulid)
        return Result.err(FatalError("Advertise user not found"))

    detail = TransactionDetail(
        external_id=event.external_id,
        customer_id=paid.customer_id,
        user_ulid=paid.user_ulid,
        subscription_external_id="",
        provider=event.provider,
        product_code="",
        receipt_number=paid.receipt_number,
        currency=paid.balance.currency,
        paid_at=paid.balance.occurred_at,
    )
    transaction_ret = save_captured_transaction_data(detail, event.occurred_at)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    sale_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.SALE, [paid.balance])
    if sale_ret.is_err:
        return Result.err(sale_ret.err_value)

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(AdvertiseFilterOption(ulid=paid.advertise_ulid, owner_id=user.user.id), AdvertiseSortOption(), AdvertisePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.error("not found", external_id=event.external_id, advertise_ulid=paid.advertise_ulid)
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.status == AdStatus.ACTIVE and obj.transaction_id != 0:
        return Result.ok(None)

    period = localdate(paid.balance.occurred_at) + timedelta(days=obj.weeks * 7 - 1)
    ad_ret = repo.bulk_save([replace(obj, transaction_id=payment_transaction.id, status=AdStatus.ACTIVE, ends_on=period)])
    if ad_ret.is_err:
        return Result.err(ad_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=paid.balance.amount, advertise_ulid=paid.advertise_ulid)
    return Result.ok(None)


@Result.shield_exception()
def record_refund(event: PaymentEventData, refund: RefundContentData) -> Result[None, CommandError]:
    transaction_ret = save_refunded_transaction_data(event.provider, event.external_id, event.occurred_at)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    ledger_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.REFUND, refund.balances)
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    reversal_ret = save_ledger_entry_data(event, payment_transaction.external_id, LedgerEntryType.TRANSFER_REVERSAL, refund.transfer_balances)
    if reversal_ret.is_err:
        return Result.err(reversal_ret.err_value)

    purchase_repo = injector.get(PurchaseInterface)
    purchase_ids_ret = purchase_repo.get_ids(PurchaseFilterOption(transaction_id=payment_transaction.id), PurchaseSortOption(), PurchasePageOption())
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    purchase_delete_ret = purchase_repo.bulk_delete(purchase_ids)
    if purchase_delete_ret.is_err:
        return Result.err(purchase_delete_ret.err_value)

    log.info("recorded", external_id=event.external_id)
    return Result.ok(None)


@Result.shield_exception()
def save_payout_data(event: PaymentEventData, payout: PayoutContentData) -> Result[None, CommandError]:
    detail = PayoutDetail(
        external_id=event.external_id,
        provider=event.provider,
        currency=payout.currency,
        amount=payout.amount,
        arrives_at=payout.arrives_at,
        balance_external_ids=payout.balance_external_ids,
    )
    payout_ret = save_provider_payout_data(payout.status, detail, event.occurred_at)
    if payout_ret.is_err:
        return Result.err(payout_ret.err_value)

    ledger_ret = save_linked_ledger_data(event.provider, event.external_id, payout.balance_external_ids, event.occurred_at)
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=payout.amount)
    return Result.ok(None)


@Result.shield_exception()
def save_processed_payment_event_data(event: PaymentEventData) -> Result[None, CommandError]:
    apply_ret = apply_payment_event(event)
    if apply_ret.is_err:
        return Result.err(apply_ret.err_value)

    repo = injector.get(PaymentEventInterface)
    save_ret = repo.bulk_save([replace(event, processed_at=datetime.now(timezone.utc), last_error="")])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_failed_payment_event_data(event: PaymentEventData, error: str) -> Result[None, FatalError]:
    attempts = event.attempts + 1
    repo = injector.get(PaymentEventInterface)
    save_ret = repo.bulk_save([replace(event, attempts=attempts, last_error=error)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if attempts >= PAYMENT_EVENT_MAX_ATTEMPTS:
        log.error("gave up", event_id=event.event_id, event_type=event.event_type.value, attempts=attempts, error=error)
    else:
        log.warning("process failed", event_id=event.event_id, event_type=event.event_type.value, attempts=attempts, error=error)
    return Result.ok(None)


@Result.shield_exception()
def save_ledger_entry_data(event: PaymentEventData, transaction_external_id: str, entry_type: LedgerEntryType, balances: list[BalanceData]) -> Result[None, CommandError]:
    entries: list[LedgerEntryRecorded] = []
    for balance in balances:
        entries.append(LedgerEntryRecorded(
            transaction_external_id=transaction_external_id,
            event_id=event.event_id,
            external_id=balance.external_id,
            entry_type=entry_type,
            amount=balance.amount,
            tax_amount=included_tax(balance.amount, TAX_RATE),
            occurred_at=balance.occurred_at,
        ))
        if balance.fee != 0:
            entries.append(LedgerEntryRecorded(
                transaction_external_id=transaction_external_id,
                event_id=event.event_id,
                external_id=balance.external_id,
                entry_type=LedgerEntryType.FEE,
                amount=-balance.fee,
                tax_amount=0,
                occurred_at=balance.occurred_at,
            ))

    ledger_ret = save_recorded_ledger_data(event.provider, entries, event.occurred_at)
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_payment_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_payment_projection_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    subscription_ret = save_subscription_projection_data()
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    transaction_ret = save_transaction_projection_data()
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payout_ret = save_payout_projection_data()
    if payout_ret.is_err:
        return Result.err(payout_ret.err_value)

    ledger_ret = save_ledger_projection_data()
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    repo = injector.get(PaymentEventInterface)
    ids_ret = repo.get_ids(PaymentEventFilterOption(is_processed=True), PaymentEventSortOption(), PaymentEventPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    for start in range(0, len(ids), REPLAY_BATCH_SIZE):
        objs_ret = repo.bulk_get(ids[start:start + REPLAY_BATCH_SIZE])
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        for obj in objs:
            apply_ret = apply_payment_event(obj)
            if apply_ret.is_err:
                log.error("replay failed", event_id=obj.event_id, error=apply_ret.err_value.message)
                return Result.err(apply_ret.err_value)

    log.info("replayed", count=len(ids))
    return Result.ok(len(ids))


@Result.shield_exception()
def delete_payment_projection_data() -> Result[None, FatalError]:
    purchase_repo = injector.get(PurchaseInterface)
    purchase_ids_ret = purchase_repo.get_ids(PurchaseFilterOption(), PurchaseSortOption(), PurchasePageOption())
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    purchase_ret = purchase_repo.bulk_delete(purchase_ids)
    if purchase_ret.is_err:
        return Result.err(purchase_ret.err_value)

    ledger_ret = delete_ledger_projection_data()
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    payout_ret = delete_payout_projection_data()
    if payout_ret.is_err:
        return Result.err(payout_ret.err_value)

    advertise_ret = delete_advertise_projection_data()
    if advertise_ret.is_err:
        return Result.err(advertise_ret.err_value)

    transaction_ret = delete_transaction_projection_data()
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    subscription_ret = delete_subscription_projection_data()
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_advertise_projection_data() -> Result[None, FatalError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(AdvertiseFilterOption(), AdvertiseSortOption(), AdvertisePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    ad_ret = repo.bulk_save([replace(obj, transaction_id=0) for obj in objs if obj.transaction_id != 0])
    if ad_ret.is_err:
        return Result.err(ad_ret.err_value)

    return Result.ok(None)

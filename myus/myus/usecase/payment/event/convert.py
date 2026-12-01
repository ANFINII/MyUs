from dataclasses import replace
from datetime import datetime, timedelta, timezone
from typing import assert_never
from django.utils.timezone import localdate
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption as AdvertiseFilterOption, PageOption as AdvertisePageOption, SortOption as AdvertiseSortOption
from myus.domain.payment.event.data import AdvertisePaidContentData, BalanceData, PaymentEventData, PaymentFailedContentData, PaymentPaidContentData, PayoutContentData, ProviderSubscriptionData, PurchasePaidContentData, RefundContentData
from myus.domain.payment.event.interface import FilterOption as PaymentEventFilterOption, PageOption as PaymentEventPageOption, SortOption as PaymentEventSortOption, PaymentEventInterface
from myus.domain.payment.ledger.data import LedgerEntryData
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.payout.data import PayoutData
from myus.domain.payment.payout.interface import FilterOption as PayoutFilterOption, PageOption as PayoutPageOption, SortOption as PayoutSortOption, PayoutInterface
from myus.domain.payment.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.domain.payment.purchase.data import PurchaseData
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.payment.subscription.interface import FilterOption as SubscriptionFilterOption, PageOption as SubscriptionPageOption, SortOption as SubscriptionSortOption, SubscriptionInterface
from myus.domain.payment.transaction.data import TransactionData
from myus.domain.payment.transaction.interface import FilterOption as TransactionFilterOption, PageOption as TransactionPageOption, SortOption as TransactionSortOption, TransactionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import CommandError, FatalError, Result
from myus.utils.enum.advertise import AdStatus
from myus.utils.enum.payment import LedgerEntryType, PaymentStatus
from myus.utils.functions.map import payment_status_rank
from myus.utils.functions.payment import included_tax
from ..common import TAX_RATE, save_payment_customer_data
from ..product.convert import get_purchase_expires_at_data
from ..seller.convert import get_product_seller_id_data
from ..subscription.convert import save_provider_subscription_data, delete_subscription_projection_data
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
        case PaymentFailedContentData():
            ret = update_transaction_status(event, PaymentStatus.FAILED)
        case RefundContentData() as refund:
            ret = record_refund(event, refund)
        case PayoutContentData() as payout:
            ret = save_payout_data(event, payout)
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
def save_payment_data(event: PaymentEventData, paid: PaymentPaidContentData) -> Result[None, FatalError]:
    user_ret = get_user_data(ulid=paid.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=event.external_id, user_ulid=paid.user_ulid)
        return Result.err(FatalError("Payment user not found"))

    customer_ret = save_payment_customer_data(user.user.id, event.provider, paid.customer_id)
    if customer_ret.is_err:
        return Result.err(customer_ret.err_value)

    customer_id = customer_ret.ok_value
    subscription_id = 0
    seller_id = 0
    if len(paid.subscription_external_id) > 0:
        subscription_repo = injector.get(SubscriptionInterface)
        subscription_ids_ret = subscription_repo.get_ids(SubscriptionFilterOption(provider=event.provider.value, external_id=paid.subscription_external_id), SubscriptionSortOption(), SubscriptionPageOption(limit=1))
        if subscription_ids_ret.is_err:
            return Result.err(subscription_ids_ret.err_value)

        subscription_ids = subscription_ids_ret.ok_value
        if len(subscription_ids) == 0:
            log.warning("subscription not yet recorded", external_id=event.external_id, subscription=paid.subscription_external_id)
            return Result.err(FatalError("Payment subscription not yet recorded"))

        subscription_id = subscription_ids[0]
        subscriptions_ret = subscription_repo.bulk_get([subscription_id])
        if subscriptions_ret.is_err:
            return Result.err(subscriptions_ret.err_value)

        subscriptions = subscriptions_ret.ok_value
        seller_ret = get_product_seller_id_data(subscriptions[0].product_code)
        if seller_ret.is_err:
            return Result.err(seller_ret.err_value)

        seller_id = seller_ret.ok_value

    transaction_ret = get_transaction_data(event)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    if payment_transaction is None or payment_transaction.last_event_at <= event.occurred_at:
        status = PaymentStatus.CAPTURED
        if payment_transaction is not None and payment_status_rank(payment_transaction.status) > payment_status_rank(status):
            status = payment_transaction.status

        transaction = TransactionData(
            id=payment_transaction.id if payment_transaction is not None else 0,
            payment_customer_id=customer_id,
            subscription_id=subscription_id,
            seller_id=seller_id,
            external_id=event.external_id,
            receipt_number=paid.receipt_number,
            status=status,
            currency=paid.balance.currency,
            tax_rate=TAX_RATE,
            paid_at=paid.balance.occurred_at,
            last_event_at=event.occurred_at,
        )
        save_ret = save_transaction_data(transaction)
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        transaction_id = save_ret.ok_value
        payment_transaction = replace(transaction, id=transaction_id)

    ledger_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.SALE, [paid.balance])
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    if len(paid.transfer_balances) > 0:
        transfer_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.TRANSFER, paid.transfer_balances)
        if transfer_ret.is_err:
            return Result.err(transfer_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=paid.balance.amount)
    return Result.ok(None)


@Result.shield_exception()
def save_purchase_data(event: PaymentEventData, purchase: PurchasePaidContentData) -> Result[None, FatalError]:
    user_ret = get_user_data(ulid=purchase.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=event.external_id, user_ulid=purchase.user_ulid)
        return Result.err(FatalError("Purchase user not found"))

    customer_ret = save_payment_customer_data(user.user.id, event.provider, purchase.customer_id)
    if customer_ret.is_err:
        return Result.err(customer_ret.err_value)

    customer_id = customer_ret.ok_value
    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(ulid=purchase.product_code), ProductSortOption(), ProductPageOption(limit=1))
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    product_ids = product_ids_ret.ok_value
    products_ret = product_repo.bulk_get(product_ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    transaction_ret = get_transaction_data(event)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    if payment_transaction is None:
        transaction = TransactionData(
            id=0,
            payment_customer_id=customer_id,
            subscription_id=0,
            seller_id=products[0].seller_id if len(products) > 0 else 0,
            external_id=event.external_id,
            receipt_number=purchase.receipt_number,
            status=PaymentStatus.CAPTURED,
            currency=purchase.balance.currency,
            tax_rate=TAX_RATE,
            paid_at=purchase.balance.occurred_at,
            last_event_at=event.occurred_at,
        )
        save_ret = save_transaction_data(transaction)
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        transaction_id = save_ret.ok_value
        payment_transaction = replace(transaction, id=transaction_id)

    sale_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.SALE, [purchase.balance])
    if sale_ret.is_err:
        return Result.err(sale_ret.err_value)

    transfer_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.TRANSFER, [purchase.transfer_balance])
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
        expires_at_ret = get_purchase_expires_at_data(products[0], payment_transaction.paid_at)
        if expires_at_ret.is_err:
            return Result.err(expires_at_ret.err_value)

        expires_at = expires_at_ret.ok_value
        purchase_data = PurchaseData(id=0, user_id=user.user.id, product_id=products[0].id, transaction_id=payment_transaction.id, expires_at=expires_at)
        purchase_save_ret = repo.bulk_save([purchase_data])
        if purchase_save_ret.is_err:
            return Result.err(purchase_save_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=purchase.balance.amount, product_code=purchase.product_code)
    return Result.ok(None)


@Result.shield_exception()
def save_ad_paid_data(event: PaymentEventData, paid: AdvertisePaidContentData) -> Result[None, FatalError]:
    user_ret = get_user_data(ulid=paid.user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", external_id=event.external_id, user_ulid=paid.user_ulid)
        return Result.err(FatalError("Advertise user not found"))

    customer_ret = save_payment_customer_data(user.user.id, event.provider, paid.customer_id)
    if customer_ret.is_err:
        return Result.err(customer_ret.err_value)

    customer_id = customer_ret.ok_value
    transaction_ret = get_transaction_data(event)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    if payment_transaction is None:
        transaction = TransactionData(
            id=0,
            payment_customer_id=customer_id,
            subscription_id=0,
            seller_id=0,
            external_id=event.external_id,
            receipt_number=paid.receipt_number,
            status=PaymentStatus.CAPTURED,
            currency=paid.balance.currency,
            tax_rate=TAX_RATE,
            paid_at=paid.balance.occurred_at,
            last_event_at=event.occurred_at,
        )
        save_ret = save_transaction_data(transaction)
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        transaction_id = save_ret.ok_value
        payment_transaction = replace(transaction, id=transaction_id)

    sale_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.SALE, [paid.balance])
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
    if obj.status == AdStatus.ACTIVE:
        return Result.ok(None)

    period = localdate(paid.balance.occurred_at) + timedelta(days=obj.weeks * 7 - 1)
    ad_ret = repo.bulk_save([replace(obj, transaction_id=payment_transaction.id, status=AdStatus.ACTIVE, ends_on=period)])
    if ad_ret.is_err:
        return Result.err(ad_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=paid.balance.amount, advertise_ulid=paid.advertise_ulid)
    return Result.ok(None)


@Result.shield_exception()
def record_refund(event: PaymentEventData, refund: RefundContentData) -> Result[None, FatalError]:
    transaction_ret = get_transaction_data(event)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    if payment_transaction is None:
        log.warning("transaction not yet recorded", external_id=event.external_id)
        return Result.err(FatalError("Refund transaction not yet recorded"))

    ledger_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.REFUND, refund.balances)
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    reversal_ret = save_ledger_entry_data(payment_transaction.id, event.id, LedgerEntryType.TRANSFER_REVERSAL, refund.transfer_balances)
    if reversal_ret.is_err:
        return Result.err(reversal_ret.err_value)

    status_ret = update_transaction_status(event, PaymentStatus.REFUNDED)
    if status_ret.is_err:
        return Result.err(status_ret.err_value)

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
def save_payout_data(event: PaymentEventData, payout: PayoutContentData) -> Result[None, FatalError]:
    repo = injector.get(PayoutInterface)
    ids_ret = repo.get_ids(PayoutFilterOption(provider=event.provider.value, external_id=event.external_id), PayoutSortOption(), PayoutPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    payouts_ret = repo.bulk_get(ids)
    if payouts_ret.is_err:
        return Result.err(payouts_ret.err_value)

    payouts = payouts_ret.ok_value
    if len(payouts) > 0 and payouts[0].last_event_at > event.occurred_at:
        log.info("event is older than applied", external_id=event.external_id, event_id=event.event_id)
        return Result.ok(None)

    data = PayoutData(
        id=ids[0] if len(ids) > 0 else 0,
        external_id=event.external_id,
        provider=event.provider,
        status=payout.status,
        currency=payout.currency,
        amount=payout.amount,
        arrives_at=payout.arrives_at,
        last_event_at=event.occurred_at,
    )
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    new_ids = save_ret.ok_value
    payout_id = ids[0] if len(ids) > 0 else new_ids[0]

    ledger_repo = injector.get(LedgerEntryInterface)
    entry_ids_ret = ledger_repo.get_ids(LedgerEntryFilterOption(external_ids=payout.balance_external_ids), LedgerEntrySortOption(), LedgerEntryPageOption())
    if entry_ids_ret.is_err:
        return Result.err(entry_ids_ret.err_value)

    entry_ids = entry_ids_ret.ok_value
    entries_ret = ledger_repo.bulk_get(entry_ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    entries_save_ret = ledger_repo.bulk_save([replace(e, payout_id=payout_id) for e in entries])
    if entries_save_ret.is_err:
        return Result.err(entries_save_ret.err_value)

    log.info("recorded", external_id=event.external_id, amount=payout.amount, entries=len(entries))
    return Result.ok(None)


@Result.shield_exception()
def get_transaction_data(event: PaymentEventData) -> Result[TransactionData | None, FatalError]:
    repo = injector.get(TransactionInterface)
    ids_ret = repo.get_ids(TransactionFilterOption(provider=event.provider.value, external_id=event.external_id), TransactionSortOption(), TransactionPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    transactions_ret = repo.bulk_get(ids)
    if transactions_ret.is_err:
        return Result.err(transactions_ret.err_value)

    transactions = transactions_ret.ok_value
    if len(transactions) == 0:
        return Result.ok(None)

    return Result.ok(transactions[0])


@Result.shield_exception()
def update_transaction_status(event: PaymentEventData, status: PaymentStatus) -> Result[None, FatalError]:
    transaction_ret = get_transaction_data(event)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    payment_transaction = transaction_ret.ok_value
    if payment_transaction is None:
        log.warning("not found", external_id=event.external_id, status=status.value)
        return Result.ok(None)

    if payment_status_rank(status) < payment_status_rank(payment_transaction.status):
        log.info("status not downgraded", external_id=event.external_id, current=payment_transaction.status.value, status=status.value)
        return Result.ok(None)

    if payment_transaction.last_event_at > event.occurred_at:
        log.info("event is older than applied", external_id=event.external_id, event_id=event.event_id)
        return Result.ok(None)

    save_ret = save_transaction_data(replace(payment_transaction, status=status, last_event_at=event.occurred_at))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    log.info("status updated", external_id=event.external_id, status=status.value)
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
def save_transaction_data(data: TransactionData) -> Result[int, FatalError]:
    repo = injector.get(TransactionInterface)
    ret = repo.bulk_save([data])
    if ret.is_err:
        return Result.err(ret.err_value)

    new_ids = ret.ok_value
    return Result.ok(data.id if data.id != 0 else new_ids[0])


@Result.shield_exception()
def save_ledger_entry_data(transaction_id: int, event_id: int, entry_type: LedgerEntryType, balances: list[BalanceData]) -> Result[None, FatalError]:
    repo = injector.get(LedgerEntryInterface)
    external_ids = [b.external_id for b in balances]
    ids_ret = repo.get_ids(LedgerEntryFilterOption(transaction_id=transaction_id, external_ids=external_ids), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    entries_ret = repo.bulk_get(ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    recorded = {(e.external_id, e.entry_type) for e in entries}
    new_entries: list[LedgerEntryData] = []
    for balance in balances:
        if (balance.external_id, entry_type) not in recorded:
            new_entries.append(LedgerEntryData(
                id=0,
                transaction_id=transaction_id,
                payout_id=0,
                event_id=event_id,
                external_id=balance.external_id,
                entry_type=entry_type,
                amount=balance.amount,
                tax_amount=included_tax(balance.amount, TAX_RATE),
                occurred_at=balance.occurred_at,
            ))
        if balance.fee != 0 and (balance.external_id, LedgerEntryType.FEE) not in recorded:
            new_entries.append(LedgerEntryData(
                id=0,
                transaction_id=transaction_id,
                payout_id=0,
                event_id=event_id,
                external_id=balance.external_id,
                entry_type=LedgerEntryType.FEE,
                amount=-balance.fee,
                tax_amount=0,
                occurred_at=balance.occurred_at,
            ))

    save_ret = repo.bulk_save(new_entries)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_payment_projection_data() -> Result[int, CommandError]:
    delete_ret = delete_payment_projection_data()
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    repo = injector.get(PaymentEventInterface)
    ids_ret = repo.get_ids(PaymentEventFilterOption(is_processed=True), PaymentEventSortOption(), PaymentEventPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    for start in range(0, len(ids), REPLAY_BATCH_SIZE):
        events_ret = repo.bulk_get(ids[start:start + REPLAY_BATCH_SIZE])
        if events_ret.is_err:
            return Result.err(events_ret.err_value)

        events = events_ret.ok_value
        for event in events:
            apply_ret = apply_payment_event(event)
            if apply_ret.is_err:
                log.error("replay failed", event_id=event.event_id, error=apply_ret.err_value.message)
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

    ledger_repo = injector.get(LedgerEntryInterface)
    ledger_ids_ret = ledger_repo.get_ids(LedgerEntryFilterOption(), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ledger_ids_ret.is_err:
        return Result.err(ledger_ids_ret.err_value)

    ledger_ids = ledger_ids_ret.ok_value
    ledger_ret = ledger_repo.bulk_delete(ledger_ids)
    if ledger_ret.is_err:
        return Result.err(ledger_ret.err_value)

    payout_repo = injector.get(PayoutInterface)
    payout_ids_ret = payout_repo.get_ids(PayoutFilterOption(), PayoutSortOption(), PayoutPageOption())
    if payout_ids_ret.is_err:
        return Result.err(payout_ids_ret.err_value)

    payout_ids = payout_ids_ret.ok_value
    payout_ret = payout_repo.bulk_delete(payout_ids)
    if payout_ret.is_err:
        return Result.err(payout_ret.err_value)

    transaction_repo = injector.get(TransactionInterface)
    transaction_ids_ret = transaction_repo.get_ids(TransactionFilterOption(), TransactionSortOption(), TransactionPageOption())
    if transaction_ids_ret.is_err:
        return Result.err(transaction_ids_ret.err_value)

    transaction_ids = transaction_ids_ret.ok_value
    transaction_ret = transaction_repo.bulk_delete(transaction_ids)
    if transaction_ret.is_err:
        return Result.err(transaction_ret.err_value)

    subscription_ret = delete_subscription_projection_data()
    if subscription_ret.is_err:
        return Result.err(subscription_ret.err_value)

    return Result.ok(None)

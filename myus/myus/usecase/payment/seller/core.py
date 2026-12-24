from dataclasses import replace
from datetime import datetime
from typing import assert_never
from django.utils.timezone import make_aware
from myus.domain.payment.ledger.data import LedgerEntryData
from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.plan import get_plan
from myus.domain.payment.seller.data import SELLER_COUNTRIES, PaymentSellerData
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result
from myus.utils.enum.payment import LedgerEntryType, PaymentType
from myus.utils.functions.map import country_currency
from myus.domain.payment.provider.data import SellerOnboardCreatedData, SellerOnboardData, SellerOnboardResult, SellerStatusFailedData, SellerStatusSuccessData
from myus.utils.enum.i18n import Locale
from myus.utils.functions.common import create_frontend_url
from .convert import get_payment_seller_data, save_payment_seller_data
from .dto import PaymentSellerDTO, PaymentSaleDTO
from ..ad_share.convert import get_new_share_channels_data, save_new_share_channels_data
from ..common import get_payment_repository, CHECKOUT_PROVIDER
from ...user.core import get_user_data


@Result.shield_exception()
def get_seller(user_id: int) -> Result[PaymentSellerDTO, FindError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    plan = get_plan(user.user_plan.plan)
    is_paid_content = plan is not None and plan.is_paid_content
    can_register = user.profile.country in SELLER_COUNTRIES
    is_available = is_paid_content and can_register
    currency = country_currency(user.profile.country)

    obj_ret = get_payment_seller_data(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        if can_register and not is_paid_content:
            share_channels_ret = get_new_share_channels_data(user_id)
            if share_channels_ret.is_err:
                return Result.err(share_channels_ret.err_value)

            share_channels = share_channels_ret.ok_value
            can_register = len(share_channels) > 0

        return Result.ok(PaymentSellerDTO(currency=currency, is_available=is_available, can_register=can_register, is_registered=False, is_enabled=False))

    if obj.is_enabled:
        return Result.ok(PaymentSellerDTO(currency=currency, is_available=is_available, can_register=can_register, is_registered=True, is_enabled=True))

    repo = get_payment_repository(obj.provider)
    status_ret = repo.get_seller(obj.external_id)
    if status_ret.is_err:
        return Result.err(status_ret.err_value)

    status = status_ret.ok_value
    match status:
        case SellerStatusSuccessData(is_enabled=is_enabled):
            if is_enabled != obj.is_enabled:
                save_ret = save_payment_seller_data(replace(obj, is_enabled=is_enabled))
                if save_ret.is_err:
                    return Result.err(save_ret.err_value)
            return Result.ok(PaymentSellerDTO(currency=currency, is_available=is_available, can_register=can_register, is_registered=True, is_enabled=is_enabled))
        case SellerStatusFailedData(error=error, message=message):
            log.warning("seller status failed", user_id=user_id, error=error.value, message=message)
            return Result.ok(PaymentSellerDTO(currency=currency, is_available=is_available, can_register=can_register, is_registered=True, is_enabled=obj.is_enabled))
        case _:
            assert_never(status)


@Result.shield_exception()
def onboard_seller(user_id: int, locale: Locale) -> Result[SellerOnboardResult, AccessError]:
    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    if user.profile.country not in SELLER_COUNTRIES:
        log.info("seller country unavailable", user_id=user_id)
        return Result.err(ForbiddenError("error.sellerCountryUnavailable"))

    obj_ret = get_payment_seller_data(user_id)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    plan = get_plan(user.user_plan.plan)
    is_paid_content = plan is not None and plan.is_paid_content
    if obj is None and not is_paid_content:
        share_channels_ret = get_new_share_channels_data(user_id)
        if share_channels_ret.is_err:
            return Result.err(share_channels_ret.err_value)

        share_channels = share_channels_ret.ok_value
        if len(share_channels) == 0:
            log.info("seller condition required", user_id=user_id)
            return Result.err(ForbiddenError("error.sellerConditionRequired"))

    provider = obj.provider if obj is not None else CHECKOUT_PROVIDER
    return_url = f"{create_frontend_url(locale)}/setting/payment"
    data = SellerOnboardData(
        external_id=obj.external_id if obj is not None else "",
        user_ulid=user.user.ulid,
        email=user.user.email,
        country=user.profile.country,
        return_url=return_url,
        refresh_url=return_url,
    )

    repo = get_payment_repository(provider)
    onboard_ret = repo.onboard_seller(data)
    if onboard_ret.is_err:
        return Result.err(onboard_ret.err_value)

    onboard = onboard_ret.ok_value
    if isinstance(onboard, SellerOnboardCreatedData) and obj is None:
        save_ret = save_payment_seller_data(PaymentSellerData(id=0, user_id=user_id, external_id=onboard.external_id, provider=provider, is_enabled=False))
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        start_ret = save_new_share_channels_data(user_id)
        if start_ret.is_err:
            log.error("ad share start failed", user_id=user_id, error=start_ret.err_value.message)

    return Result.ok(onboard)


@Result.shield_exception()
def get_sales(user_id: int, year: int) -> Result[list[PaymentSaleDTO], FatalError]:
    repo = injector.get(LedgerEntryInterface)
    entry_types = [LedgerEntryType.SALE, LedgerEntryType.REFUND, LedgerEntryType.TRANSFER, LedgerEntryType.TRANSFER_REVERSAL]
    ids_ret = repo.get_ids(LedgerEntryFilterOption(seller_id=user_id, entry_types=entry_types, occurred_from=make_aware(datetime(year, 1, 1)), occurred_to=make_aware(datetime(year + 1, 1, 1))), LedgerEntrySortOption(), LedgerEntryPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    entries_ret = repo.bulk_get(ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    transaction_repo = injector.get(TransactionInterface)
    transactions_ret = transaction_repo.bulk_get(list({e.transaction_id for e in entries}))
    if transactions_ret.is_err:
        return Result.err(transactions_ret.err_value)

    transactions = transactions_ret.ok_value
    transaction_map = {t.id: t for t in transactions}
    entry_map: dict[tuple[int, int], list[LedgerEntryData]] = {}
    for entry in entries:
        entry_map.setdefault((entry.transaction_id, entry.event_id), []).append(entry)

    sales: list[PaymentSaleDTO] = []
    for (transaction_id, _), group in entry_map.items():
        paid = [e for e in group if e.entry_type in (LedgerEntryType.SALE, LedgerEntryType.REFUND)]
        if len(paid) == 0:
            continue

        transaction = transaction_map[transaction_id]
        amount = sum(e.amount for e in paid)
        earning = -sum(e.amount for e in group if e.entry_type in (LedgerEntryType.TRANSFER, LedgerEntryType.TRANSFER_REVERSAL))
        sales.append(PaymentSaleDTO(
            entry_type=paid[0].entry_type,
            payment_type=PaymentType.SUBSCRIPTION if transaction.subscription_id != 0 else PaymentType.ONE_TIME,
            currency=transaction.currency,
            amount=amount,
            fee=amount - earning,
            earning=earning,
            occurred_at=paid[0].occurred_at,
        ))

    return Result.ok(sales)

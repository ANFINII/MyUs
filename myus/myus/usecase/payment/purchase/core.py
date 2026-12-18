from myus.domain.payment.ledger.interface import FilterOption as LedgerEntryFilterOption, PageOption as LedgerEntryPageOption, SortOption as LedgerEntrySortOption, LedgerEntryInterface
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import LedgerEntryType
from .convert import get_purchase_dto_data
from .dto import PaymentPurchaseDTO, PaymentSellerPurchaseDTO


@Result.shield_exception()
def get_purchases(user_id: int) -> Result[list[PaymentPurchaseDTO], FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(user_id=user_id), PurchaseSortOption(is_asc=False), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    purchases_ret = get_purchase_dto_data(objs)
    if purchases_ret.is_err:
        return Result.err(purchases_ret.err_value)

    purchases = purchases_ret.ok_value
    return Result.ok([dto for _, dto in purchases])


@Result.shield_exception()
def get_seller_purchases(user_id: int) -> Result[list[PaymentSellerPurchaseDTO], FatalError]:
    product_repo = injector.get(ProductInterface)
    product_ids_ret = product_repo.get_ids(ProductFilterOption(owner_id=user_id), ProductSortOption(), ProductPageOption())
    if product_ids_ret.is_err:
        return Result.err(product_ids_ret.err_value)

    product_ids = product_ids_ret.ok_value
    if len(product_ids) == 0:
        return Result.ok([])

    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(product_ids=product_ids), PurchaseSortOption(is_asc=False), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    purchases_ret = get_purchase_dto_data(objs)
    if purchases_ret.is_err:
        return Result.err(purchases_ret.err_value)

    purchases = purchases_ret.ok_value
    ledger_repo = injector.get(LedgerEntryInterface)
    entry_types = [LedgerEntryType.SALE, LedgerEntryType.TRANSFER]
    entry_ids_ret = ledger_repo.get_ids(LedgerEntryFilterOption(seller_id=user_id, entry_types=entry_types), LedgerEntrySortOption(), LedgerEntryPageOption())
    if entry_ids_ret.is_err:
        return Result.err(entry_ids_ret.err_value)

    entry_ids = entry_ids_ret.ok_value
    entries_ret = ledger_repo.bulk_get(entry_ids)
    if entries_ret.is_err:
        return Result.err(entries_ret.err_value)

    entries = entries_ret.ok_value
    amount_map: dict[int, int] = {}
    earning_map: dict[int, int] = {}
    for entry in entries:
        if entry.entry_type == LedgerEntryType.SALE:
            amount_map[entry.transaction_id] = amount_map.get(entry.transaction_id, 0) + entry.amount
        else:
            earning_map[entry.transaction_id] = earning_map.get(entry.transaction_id, 0) - entry.amount

    sales: list[PaymentSellerPurchaseDTO] = []
    for obj, dto in purchases:
        amount = amount_map.get(obj.transaction_id)
        if amount is None:
            log.error("not found", purchase_id=obj.id, transaction_id=obj.transaction_id)
            continue

        earning = earning_map.get(obj.transaction_id, 0)
        sales.append(PaymentSellerPurchaseDTO(media_type=dto.media_type, ulid=dto.ulid, title=dto.title, thumbnail=dto.thumbnail, currency=dto.currency, amount=amount, fee=amount - earning, earning=earning, created_at=dto.created_at, channel=dto.channel))

    return Result.ok(sales)

from dataclasses import replace
from datetime import date, datetime, time, timedelta, timezone
from typing import assert_never
from django.utils.timezone import make_aware
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.payment.plan import get_plan
from myus.domain.payment.provider.data import PriceCreateData, PriceCreatedData, PriceCreateFailedData
from myus.domain.payment.purchase.data import PurchaseData
from myus.domain.payment.purchase.interface import FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.product.data import PriceData, PriceExternalData, ProductData
from myus.domain.product.interface import FilterOption as ProductFilterOption, PageOption as ProductPageOption, SortOption as ProductSortOption, ProductInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import PaymentProvider, ProductStatus, ProductType
from myus.utils.functions.map import product_item_type
from ..payment.common import get_payment_repository


CHAT_PURCHASE_DAYS = 30


@Result.shield_exception()
def get_products_data(product_type: ProductType, object_ids: list[int]) -> Result[list[ProductData], FatalError]:
    if len(object_ids) == 0:
        return Result.ok([])

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(type=product_type, object_type=product_item_type(product_type), object_ids=object_ids), ProductSortOption(), ProductPageOption(limit=len(object_ids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def get_product_data(product_type: ProductType, object_id: int) -> Result[ProductData | None, FatalError]:
    objs_ret = get_products_data(product_type, [object_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def get_plan_products_data() -> Result[list[ProductData], FatalError]:
    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(type=ProductType.PLAN), ProductSortOption(), ProductPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def get_plan_product_data(plan_name: str) -> Result[ProductData | None, FatalError]:
    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(type=ProductType.PLAN, name=plan_name), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def save_product_data(data: ProductData) -> Result[None, FatalError]:
    repo = injector.get(ProductInterface)
    save_ret = repo.bulk_save([data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_products_data(product_type: ProductType, object_ids: list[int]) -> Result[None, FatalError]:
    if len(object_ids) == 0:
        return Result.ok(None)

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(type=product_type, object_type=product_item_type(product_type), object_ids=object_ids), ProductSortOption(), ProductPageOption(limit=len(object_ids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_price_data(price_ulid: str) -> Result[PriceData | None, FatalError]:
    if price_ulid == "":
        return Result.ok(None)

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(price_ulids=[price_ulid]), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        return Result.ok(None)

    return Result.ok(next((p for p in [objs[0].price, *objs[0].past_prices] if p.ulid == price_ulid), None))


@Result.shield_exception()
def get_price_external_id_data(provider: PaymentProvider, product: ProductData, name: str) -> Result[str | PriceCreateFailedData, FatalError]:
    external = next((e for e in product.price.externals if e.provider == provider), None)
    if external is not None:
        return Result.ok(external.external_id)

    interval = product.price.interval
    if interval is None:
        return Result.err(FatalError(f"not recurring price_ulid={product.price.ulid}"))

    payment_repo = get_payment_repository(provider)
    create_ret = payment_repo.create_price(PriceCreateData(product_ulid=product.ulid, price_ulid=product.price.ulid, name=name, interval=interval, currency=product.price.currency, amount=product.price.amount))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    created = create_ret.ok_value
    match created:
        case PriceCreatedData(external_id=external_id):
            latest_ret = get_price_product_data(product.price.id)
            if latest_ret.is_err:
                return Result.err(latest_ret.err_value)

            latest = latest_ret.ok_value
            if latest is None or latest.price.id != product.price.id:
                log.warning("price changed", product_id=product.id, price_id=product.price.id)
                return Result.ok(external_id)

            if any(e.provider == provider for e in latest.price.externals):
                return Result.ok(external_id)

            repo = injector.get(ProductInterface)
            externals = [*latest.price.externals, PriceExternalData(id=0, external_id=external_id, provider=provider)]
            save_ret = repo.bulk_save([replace(latest, price=replace(latest.price, externals=externals))])
            if save_ret.is_err:
                return Result.err(save_ret.err_value)

            return Result.ok(external_id)
        case PriceCreateFailedData():
            return Result.ok(created)
        case _:
            assert_never(created)


@Result.shield_exception()
def get_subscription_price_data(provider: PaymentProvider, price_external_id: str, product_code: str, started_at: datetime) -> Result[PriceData | None, FatalError]:
    if price_external_id != "":
        repo = injector.get(ProductInterface)
        ids_ret = repo.get_ids(ProductFilterOption(price_external_id=price_external_id, provider=provider), ProductSortOption(), ProductPageOption(limit=1))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        if len(objs) > 0:
            prices = [objs[0].price, *objs[0].past_prices]
            return Result.ok(next((p for p in prices if any(e.external_id == price_external_id and e.provider == provider for e in p.externals)), None))

    product_ret = get_plan_product_data(product_code) if get_plan(product_code) is not None else get_product_by_ulid_data(product_code)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    if product is None:
        return Result.ok(None)

    return Result.ok(purchase_price(product, "", started_at))


@Result.shield_exception()
def get_price_product_data(price_id: int) -> Result[ProductData | None, FatalError]:
    if price_id == 0:
        return Result.ok(None)

    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(price_ids=[price_id]), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


def product_code(product: ProductData) -> str:
    return product.name if product.type == ProductType.PLAN else product.ulid


@Result.shield_exception()
def get_product_by_ulid_data(product_ulid: str) -> Result[ProductData | None, FatalError]:
    repo = injector.get(ProductInterface)
    ids_ret = repo.get_ids(ProductFilterOption(ulid=product_ulid), ProductSortOption(), ProductPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


def convert_sale_product(product: ProductData | None, banned_at: datetime | None) -> ProductData | None:
    if product is None or banned_at is None:
        return product

    return replace(product, status=ProductStatus.STOPPED)


def find_price(product: ProductData, price_id: int) -> PriceData | None:
    return next((p for p in [product.price, *product.past_prices] if p.id == price_id), None)


def purchase_price(product: ProductData, price_ulid: str, paid_at: datetime) -> PriceData | None:
    prices = [product.price, *product.past_prices]
    if price_ulid != "":
        return next((p for p in prices if p.ulid == price_ulid), None)

    paid = [p for p in prices if p.created_at <= paid_at]
    if len(paid) > 0:
        return max(paid, key=lambda p: p.created_at)

    return min(prices, key=lambda p: p.created_at)


@Result.shield_exception()
def get_purchase_ids_data(product_ids: list[int], user_id: int = 0) -> Result[list[int], FatalError]:
    if len(product_ids) == 0:
        return Result.ok([])

    repo = injector.get(PurchaseInterface)
    active_at = datetime.now(timezone.utc) if user_id != 0 else None
    ids_ret = repo.get_ids(PurchaseFilterOption(user_id=user_id, product_ids=product_ids, active_at=active_at), PurchaseSortOption(), PurchasePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    return Result.ok(ids)


@Result.shield_exception()
def get_product_purchase_ids_data(product_type: ProductType, object_ids: list[int], user_id: int = 0) -> Result[list[int], FatalError]:
    objs_ret = get_products_data(product_type, object_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    purchase_ids_ret = get_purchase_ids_data([p.id for p in objs], user_id)
    if purchase_ids_ret.is_err:
        return Result.err(purchase_ids_ret.err_value)

    purchase_ids = purchase_ids_ret.ok_value
    return Result.ok(purchase_ids)


@Result.shield_exception()
def get_purchased_object_ids_data(product_type: ProductType, user_id: int) -> Result[list[int], FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(user_id=user_id, active_at=datetime.now(timezone.utc)), PurchaseSortOption(), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    purchases_ret = repo.bulk_get(ids)
    if purchases_ret.is_err:
        return Result.err(purchases_ret.err_value)

    purchases = purchases_ret.ok_value
    product_repo = injector.get(ProductInterface)
    products_ret = product_repo.bulk_get(list({p.product_id for p in purchases}))
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    return Result.ok([p.items[0].object_id for p in products if p.type == product_type and len(p.items) > 0])


@Result.shield_exception()
def get_purchase_expires_at_data(product: ProductData, paid_at: datetime) -> Result[datetime | None, FatalError]:
    if product.type != ProductType.CHAT:
        return Result.ok(None)

    repo = injector.get(ChatInterface)
    chats_ret = repo.bulk_get([product.items[0].object_id])
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    chats = chats_ret.ok_value
    if len(chats) == 0:
        log.error("not found", chat_id=product.items[0].object_id)

    period = chats[0].ends_on if len(chats) > 0 else None
    if period is None:
        return Result.ok(paid_at + timedelta(days=CHAT_PURCHASE_DAYS))

    return Result.ok(chat_period_expires_at(period))


def chat_period_expires_at(period: date) -> datetime:
    return make_aware(datetime.combine(period + timedelta(days=1), time()))


@Result.shield_exception()
def get_active_purchase_data(product_id: int, user_id: int) -> Result[PurchaseData | None, FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(user_id=user_id, product_ids=[product_id], active_at=datetime.now(timezone.utc)), PurchaseSortOption(is_asc=False), PurchasePageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def extend_chat_purchase_data(product_id: int, period: date, extended_period: date) -> Result[list[int], FatalError]:
    repo = injector.get(PurchaseInterface)
    ids_ret = repo.get_ids(PurchaseFilterOption(product_ids=[product_id]), PurchaseSortOption(), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    expires_at = chat_period_expires_at(period)
    extended_expires_at = chat_period_expires_at(extended_period)
    purchases = [replace(o, expires_at=extended_expires_at) for o in objs if o.expires_at == expires_at]
    save_ret = repo.bulk_save(purchases)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(list({p.user_id for p in purchases}))

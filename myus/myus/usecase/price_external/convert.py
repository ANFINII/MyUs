from typing import assert_never
from myus.domain.payment.provider.data import PriceCreateData, PriceCreatedData, PriceCreateFailedData
from myus.domain.price_external.data import PriceExternalData
from myus.domain.price_external.interface import FilterOption as PriceExternalFilterOption, PageOption as PriceExternalPageOption, SortOption as PriceExternalSortOption, PriceExternalInterface
from myus.domain.product.product.data import ProductData
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import PaymentProvider
from ..payment.common import get_payment_repository


@Result.shield_exception()
def get_price_external_id_data(provider: PaymentProvider, product: ProductData, name: str) -> Result[str | PriceCreateFailedData, FatalError]:
    repo = injector.get(PriceExternalInterface)
    ids_ret = repo.get_ids(PriceExternalFilterOption(price_id=product.price.id, provider=provider.value), PriceExternalSortOption(), PriceExternalPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) > 0:
        return Result.ok(objs[0].external_id)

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
            save_ret = repo.bulk_save([PriceExternalData(id=0, price_id=product.price.id, external_id=external_id, provider=provider)])
            if save_ret.is_err:
                return Result.err(save_ret.err_value)

            return Result.ok(external_id)
        case PriceCreateFailedData():
            return Result.ok(created)
        case _:
            assert_never(created)

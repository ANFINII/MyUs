from django.db import transaction
from django.db.models import Prefetch, Q
from django.db.models.query import QuerySet
from myus.db.models.product import Price, PriceExternal, Product, ProductItem
from myus.domain.product.data import PriceData, PriceExternalData, ProductData
from myus.domain.product.interface import FilterOption, PageOption, PriceExternalFilterOption, PriceExternalSortOption, PriceFilterOption, PriceSortOption, ProductInterface, SortOption
from myus.domain.product.validation import validate, validate_price_external
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, convert_price_data, convert_price_external_data, is_same_price, item_field, marshal_data, marshal_item, marshal_price, marshal_price_external_data
from ..common import get_save_new_ids, page_queryset, sort_ids


PRODUCT_FIELDS = ["owner_id", "type", "name", "status"]
PRICE_EXTERNAL_FIELDS = ["price_id", "external_id", "provider"]


class ProductRepository(ProductInterface):
    def queryset(self) -> QuerySet[Product]:
        return Product.objects.prefetch_related(Prefetch("prices", queryset=Price.objects.filter(is_active=True)), "items")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid != "":
            q_list.append(Q(ulid=filter.ulid))
        if filter.owner_id != 0:
            q_list.append(Q(owner_id=filter.owner_id))
        if filter.type is not None:
            q_list.append(Q(type=filter.type))
        if filter.name != "":
            q_list.append(Q(name=filter.name))
        if len(filter.price_ids) > 0:
            q_list.append(Q(prices__id__in=filter.price_ids))
        if filter.object_type is not None:
            q_list.append(Q(**{f"items__{item_field(filter.object_type)}_id__in": filter.object_ids}))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Product.objects.filter(*q_list).distinct().order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[ProductData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[ProductData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        with transaction.atomic():
            models = [marshal_data(o) for o in objs]
            new_ids = get_save_new_ids(models, PRODUCT_FIELDS)
            new_id_iter = iter(new_ids)
            product_ids = [o.id if o.id != 0 else next(new_id_iter) for o in objs]
            active_prices = {p.product_id: p for p in Price.objects.filter(product_id__in=product_ids, is_active=True)}
            changed = [(product_id, o.price) for product_id, o in zip(product_ids, objs) if o.price.id == 0 and not is_same_price(active_prices.get(product_id), o.price)]
            Price.objects.filter(product_id__in=[product_id for product_id, _ in changed], is_active=True).update(is_active=False)
            Price.objects.bulk_create([marshal_price(product_id, price) for product_id, price in changed])
            new_objs = [o for o in objs if o.id == 0]
            ProductItem.objects.bulk_create([marshal_item(product_id, item) for product_id, obj in zip(new_ids, new_objs) for item in obj.items])

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        Product.objects.filter(id__in=ids).delete()
        return Result.ok(None)

    @Result.shield_exception()
    def get_price_ids(self, filter: PriceFilterOption, sort: PriceSortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.ulid != "":
            q_list.append(Q(ulid=filter.ulid))
        if filter.product_id != 0:
            q_list.append(Q(product_id=filter.product_id))
        if filter.created_before is not None:
            q_list.append(Q(created_at__lte=filter.created_before))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Price.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get_price(self, ids: list[int]) -> Result[list[PriceData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(Price.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_price_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def get_price_external_ids(self, filter: PriceExternalFilterOption, sort: PriceExternalSortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.price_id != 0:
            q_list.append(Q(price_id=filter.price_id))
        if filter.external_id != "":
            q_list.append(Q(external_id=filter.external_id))
        if len(filter.provider) > 0:
            q_list.append(Q(provider=filter.provider))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = PriceExternal.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get_price_external(self, ids: list[int]) -> Result[list[PriceExternalData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(PriceExternal.objects.filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_price_external_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save_price_external(self, objs: list[PriceExternalData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate_price_external(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_price_external_data(o) for o in objs]
        new_ids = get_save_new_ids(models, PRICE_EXTERNAL_FIELDS)

        return Result.ok(new_ids)

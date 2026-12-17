from typing import assert_never
from myus.domain.payment.plan import get_plan
from myus.utils.common.result import Result, ValidationError
from myus.utils.enum.payment import PriceType, ProductType
from myus.utils.functions.map import product_item_type
from .data import ProductData


BLOG_PRICE_MIN = 300
BLOG_PRICE_MAX = 50000
BLOG_STANDARD_PRICE_MAX = 5000
HIRES_PRICE_MIN = 300
HIRES_PRICE_MAX = 5000
COMIC_PRICE_MIN = 300
COMIC_PRICE_MAX = 5000
PICTURE_PRICE_MIN = 300
PICTURE_PRICE_MAX = 50000
PICTURE_STANDARD_PRICE_MAX = 5000
CHAT_PRICE_MIN = 500
CHAT_PRICE_MAX = 50000
CHAT_STANDARD_PRICE_MAX = 10000
MEMBERSHIP_PRICE_MIN = 300
MEMBERSHIP_PRICE_MAX = 10000
MEMBERSHIP_SUBSCRIBER_MIN = 10000
MEMBERSHIP_DESCRIPTION_MAX = 1000
MEMBERSHIP_PERK_COUNT_MAX = 3
MEMBERSHIP_PERK_MAX = 50
PLAN_PRICE_MIN = 100
PLAN_PRICE_MAX = 10000
PRICE_UNIT = 10


def price_range(product_type: ProductType) -> tuple[int, int]:
    match product_type:
        case ProductType.PLAN:
            return PLAN_PRICE_MIN, PLAN_PRICE_MAX
        case ProductType.BLOG:
            return BLOG_PRICE_MIN, BLOG_PRICE_MAX
        case ProductType.HIRES:
            return HIRES_PRICE_MIN, HIRES_PRICE_MAX
        case ProductType.COMIC:
            return COMIC_PRICE_MIN, COMIC_PRICE_MAX
        case ProductType.PICTURE:
            return PICTURE_PRICE_MIN, PICTURE_PRICE_MAX
        case ProductType.CHAT:
            return CHAT_PRICE_MIN, CHAT_PRICE_MAX
        case ProductType.MEMBERSHIP:
            return MEMBERSHIP_PRICE_MIN, MEMBERSHIP_PRICE_MAX
        case _:
            assert_never(product_type)


def standard_price_max(product_type: ProductType) -> int:
    match product_type:
        case ProductType.BLOG:
            return BLOG_STANDARD_PRICE_MAX
        case ProductType.PICTURE:
            return PICTURE_STANDARD_PRICE_MAX
        case ProductType.CHAT:
            return CHAT_STANDARD_PRICE_MAX
        case ProductType.PLAN | ProductType.HIRES | ProductType.COMIC | ProductType.MEMBERSHIP:
            _, price_max = price_range(product_type)
            return price_max
        case _:
            assert_never(product_type)


def price_range_error(product_type: ProductType) -> str:
    match product_type:
        case ProductType.PLAN:
            return "error.planPriceRange"
        case ProductType.BLOG:
            return "error.priceRange"
        case ProductType.HIRES:
            return "error.hiresPriceRange"
        case ProductType.COMIC:
            return "error.comicPriceRange"
        case ProductType.PICTURE:
            return "error.picturePriceRange"
        case ProductType.CHAT:
            return "error.chatPriceRange"
        case ProductType.MEMBERSHIP:
            return "error.membershipPriceRange"
        case _:
            assert_never(product_type)


def price_type(product_type: ProductType) -> PriceType:
    match product_type:
        case ProductType.BLOG | ProductType.HIRES | ProductType.COMIC | ProductType.PICTURE | ProductType.CHAT:
            return PriceType.ONE_TIME
        case ProductType.PLAN | ProductType.MEMBERSHIP:
            return PriceType.RECURRING
        case _:
            assert_never(product_type)


def validate_membership_open(subscriber_count: int) -> Result[None, ValidationError]:
    if subscriber_count < MEMBERSHIP_SUBSCRIBER_MIN:
        return Result.err(ValidationError("error.membershipSubscriberRequired"))

    return Result.ok(None)


def validate(obj: ProductData) -> Result[None, ValidationError]:
    if obj.type == ProductType.PLAN:
        if obj.owner_id != 0 or get_plan(obj.name) is None:
            return Result.err(ValidationError("error.planProduct"))
    elif obj.owner_id == 0:
        return Result.err(ValidationError("error.ownerRequired"))

    object_type = product_item_type(obj.type)
    if object_type is None:
        if len(obj.items) != 0:
            return Result.err(ValidationError("error.productItem"))
    elif len(obj.items) != 1 or obj.items[0].object_type != object_type or obj.items[0].object_id == 0:
        return Result.err(ValidationError("error.productItem"))

    if len(obj.description) > MEMBERSHIP_DESCRIPTION_MAX:
        return Result.err(ValidationError("error.membershipDescriptionLength"))

    if len(obj.perks) > MEMBERSHIP_PERK_COUNT_MAX or any(len(p) == 0 or len(p) > MEMBERSHIP_PERK_MAX for p in obj.perks):
        return Result.err(ValidationError("error.membershipPerks"))

    if obj.price.type != price_type(obj.type):
        return Result.err(ValidationError("error.priceType"))

    if (obj.price.type == PriceType.RECURRING) != (obj.price.interval is not None):
        return Result.err(ValidationError("error.priceInterval"))

    price_min, price_max = price_range(obj.type)
    if not price_min <= obj.price.amount <= price_max:
        return Result.err(ValidationError(price_range_error(obj.type)))

    if obj.price.amount % PRICE_UNIT != 0:
        return Result.err(ValidationError("error.priceUnit"))

    if len(obj.price.externals) > 0 and obj.price.id == 0:
        return Result.err(ValidationError("error.priceRequired"))

    if any(len(e.external_id) == 0 for e in obj.price.externals):
        return Result.err(ValidationError("error.externalIdRequired"))

    return Result.ok(None)
